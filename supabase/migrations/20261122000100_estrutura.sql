-- =====================================================================
-- Cripto Monitor: 1/3 ESTRUTURA (tabelas, índices, gatilhos)
-- Rodar no Supabase > SQL Editor, nesta ordem: 100 → 200 → 300.
-- Pode ser rodado de novo sem estragar nada (usa "if not exists").
-- =====================================================================

-- ---------------------------------------------------------------------
-- moedas: espelho de src/lib/moedas.ts. Garante que operações, alertas
-- e cotações só aceitem moedas da lista.
-- ---------------------------------------------------------------------
create table if not exists public.moedas (
  simbolo    text primary key check (simbolo = upper(simbolo)),
  nome       text not null,
  par        text not null unique,
  ativa      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- perfis: 1 linha por usuário (criada sozinha no cadastro).
-- Guarda o nome e o chat_id do Telegram (Etapa 8).
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id                uuid primary key references auth.users (id) on delete cascade,
  nome              text,
  telegram_chat_id  bigint unique,
  resumo_diario     boolean not null default true,
  criado_em         timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- operacoes: compras e vendas de cada usuário (Etapa 5).
-- ---------------------------------------------------------------------
create table if not exists public.operacoes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  simbolo        text not null references public.moedas (simbolo),
  tipo           text not null check (tipo in ('compra', 'venda')),
  quantidade     numeric(30, 10) not null check (quantidade > 0),
  preco_usd      numeric(30, 10) not null check (preco_usd > 0),
  data_operacao  date not null default current_date,
  observacao     text check (char_length(observacao) <= 500),
  criado_em      timestamptz not null default now()
);
create index if not exists operacoes_user_simbolo_idx on public.operacoes (user_id, simbolo);

-- ---------------------------------------------------------------------
-- alertas: "avise quando BTC passar de X" (Etapa 8).
-- disparado_em preenchido = já avisou, não repete.
-- ---------------------------------------------------------------------
create table if not exists public.alertas (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  simbolo         text not null references public.moedas (simbolo),
  direcao         text not null check (direcao in ('acima', 'abaixo')),
  preco_alvo_usd  numeric(30, 10) not null check (preco_alvo_usd > 0),
  disparado_em    timestamptz,
  criado_em       timestamptz not null default now()
);
create index if not exists alertas_pendentes_idx on public.alertas (simbolo) where disparado_em is null;

-- ---------------------------------------------------------------------
-- cotacoes_atuais: último preço conhecido de cada moeda (1 linha por moeda).
-- Usada quando a API cai: a tela mostra estes dados + "podem estar desatualizados".
-- Só o servidor grava (chave service_role).
-- ---------------------------------------------------------------------
create table if not exists public.cotacoes_atuais (
  simbolo         text primary key references public.moedas (simbolo),
  preco_usd       numeric(30, 10) not null,
  preco_brl       numeric(30, 10) not null,
  variacao_4h     numeric(12, 4),
  variacao_24h    numeric(12, 4),
  volume_24h_usd  numeric(30, 2),
  cambio_usd_brl  numeric(12, 6) not null,
  atualizado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- cotacoes_diarias: "retrato" das 9h, 1 linha por moeda por dia (Etapa 7).
-- ---------------------------------------------------------------------
create table if not exists public.cotacoes_diarias (
  id              bigint generated always as identity primary key,
  data            date not null,
  simbolo         text not null references public.moedas (simbolo),
  preco_usd       numeric(30, 10) not null,
  preco_brl       numeric(30, 10) not null,
  variacao_4h     numeric(12, 4),
  variacao_24h    numeric(12, 4),
  volume_24h_usd  numeric(30, 2),
  cambio_usd_brl  numeric(12, 6) not null,
  capturado_em    timestamptz not null default now(),
  unique (data, simbolo)
);

-- ---------------------------------------------------------------------
-- especialistas: atalhos para perfis (Instagram, YouTube, X...) (Etapa 6).
-- Lista COMPARTILHADA entre Elias e Carlos; cada um edita só o que cadastrou.
-- ---------------------------------------------------------------------
create table if not exists public.especialistas (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nome        text not null check (char_length(nome) between 1 and 100),
  plataforma  text not null default 'instagram'
              check (plataforma in ('instagram', 'youtube', 'x', 'tiktok', 'site', 'outro')),
  url         text not null check (url ~* '^https://'),
  moedas      text[] not null default '{}',
  observacao  text check (char_length(observacao) <= 500),
  criado_em   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- anotacoes: "Fulano disse X sobre SOL" (Etapa 6).
-- Privada por padrão; compartilhada = true deixa o outro usuário ver.
-- ---------------------------------------------------------------------
create table if not exists public.anotacoes (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  simbolo          text not null references public.moedas (simbolo),
  especialista_id  uuid references public.especialistas (id) on delete set null,
  texto            text not null check (char_length(texto) between 1 and 2000),
  preco_usd_na_hora numeric(30, 10),
  compartilhada    boolean not null default false,
  criado_em        timestamptz not null default now()
);
create index if not exists anotacoes_simbolo_idx on public.anotacoes (simbolo, criado_em desc);

-- =====================================================================
-- GATILHOS
-- =====================================================================

-- Cria o perfil automaticamente quando um usuário é criado no painel.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Impede vender mais do que se tem (F4). Vale para incluir, editar e excluir:
-- se depois da mudança o saldo da moeda ficar negativo, a operação é desfeita.
create or replace function public.validar_saldo_operacoes()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  alvo_user uuid;
  alvo_simbolo text;
  saldo numeric;
begin
  if tg_op = 'DELETE' then
    alvo_user := old.user_id;
    alvo_simbolo := old.simbolo;
  else
    alvo_user := new.user_id;
    alvo_simbolo := new.simbolo;
  end if;

  select coalesce(sum(case when o.tipo = 'compra' then o.quantidade else -o.quantidade end), 0)
    into saldo
    from public.operacoes o
   where o.user_id = alvo_user and o.simbolo = alvo_simbolo;

  if saldo < 0 then
    raise exception 'Saldo insuficiente de %: a operação deixaria o saldo em %', alvo_simbolo, saldo
      using errcode = 'P0001', hint = 'saldo_insuficiente';
  end if;

  -- Se mudou a moeda numa edição, confere também a moeda antiga.
  if tg_op = 'UPDATE' and old.simbolo <> new.simbolo then
    select coalesce(sum(case when o.tipo = 'compra' then o.quantidade else -o.quantidade end), 0)
      into saldo
      from public.operacoes o
     where o.user_id = old.user_id and o.simbolo = old.simbolo;
    if saldo < 0 then
      raise exception 'Saldo insuficiente de %: a operação deixaria o saldo em %', old.simbolo, saldo
        using errcode = 'P0001', hint = 'saldo_insuficiente';
    end if;
  end if;

  return null;
end;
$$;

-- "deferrable initially deferred": confere no FIM da transação. Assim, apagar um
-- usuário (que apaga todas as operações dele de uma vez) não trava no meio do caminho.
drop trigger if exists conferir_saldo on public.operacoes;
create constraint trigger conferir_saldo
  after insert or update or delete on public.operacoes
  deferrable initially deferred
  for each row execute function public.validar_saldo_operacoes();

-- Ninguém troca o dono de um registro.
create or replace function public.impedir_troca_de_dono()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'Não é permitido trocar o dono do registro';
  end if;
  return new;
end;
$$;

drop trigger if exists dono_fixo on public.operacoes;
create trigger dono_fixo before update on public.operacoes
  for each row execute function public.impedir_troca_de_dono();
drop trigger if exists dono_fixo on public.alertas;
create trigger dono_fixo before update on public.alertas
  for each row execute function public.impedir_troca_de_dono();
drop trigger if exists dono_fixo on public.especialistas;
create trigger dono_fixo before update on public.especialistas
  for each row execute function public.impedir_troca_de_dono();
drop trigger if exists dono_fixo on public.anotacoes;
create trigger dono_fixo before update on public.anotacoes
  for each row execute function public.impedir_troca_de_dono();

-- =====================================================================
-- VISÃO: posição por moeda (quantidade, preço médio, total investido).
-- security_invoker = cada usuário só enxerga as próprias operações (RLS).
-- Preço médio = custo médio ponderado das COMPRAS; vendas reduzem a
-- quantidade mas não mudam o preço médio.
-- =====================================================================
create or replace view public.posicoes
with (security_invoker = true)
as
select
  o.user_id,
  o.simbolo,
  sum(case when o.tipo = 'compra' then o.quantidade else -o.quantidade end) as quantidade,
  sum(case when o.tipo = 'compra' then o.quantidade * o.preco_usd else 0 end)
    / nullif(sum(case when o.tipo = 'compra' then o.quantidade else 0 end), 0) as preco_medio_usd,
  sum(case when o.tipo = 'compra' then o.quantidade else 0 end) as total_comprado,
  sum(case when o.tipo = 'venda' then o.quantidade else 0 end) as total_vendido,
  count(*) as num_operacoes
from public.operacoes o
group by o.user_id, o.simbolo;
