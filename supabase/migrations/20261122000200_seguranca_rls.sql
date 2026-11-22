-- =====================================================================
-- Cripto Monitor: 2/3 SEGURANÇA (RLS = cada um só vê o que é seu)
-- Rodar DEPOIS do 100_estrutura.sql.
--
-- Regras:
--   • Visitante sem login (anon): não vê NADA.
--   • Usuário logado: vê/edita só as próprias operações, alertas e perfil.
--   • Moedas e cotações: todos os logados LEEM; só o servidor (service_role) grava.
--   • Especialistas: lista compartilhada; cada um edita/apaga só o que cadastrou.
--   • Anotações: privadas, a não ser que marcadas como compartilhadas.
-- O service_role (usado só no servidor, pelo cron) ignora o RLS por natureza.
-- =====================================================================

alter table public.moedas           enable row level security;
alter table public.perfis           enable row level security;
alter table public.operacoes        enable row level security;
alter table public.alertas          enable row level security;
alter table public.cotacoes_atuais  enable row level security;
alter table public.cotacoes_diarias enable row level security;
alter table public.especialistas    enable row level security;
alter table public.anotacoes        enable row level security;

-- Permissões explícitas (não dependem do padrão do Supabase).
-- 1) Zera tudo para visitante e logado...
revoke all on public.moedas, public.perfis, public.operacoes, public.alertas,
              public.cotacoes_atuais, public.cotacoes_diarias,
              public.especialistas, public.anotacoes, public.posicoes
  from anon, authenticated;

-- 2) ...e devolve só o necessário para o usuário logado (o RLS filtra as linhas).
grant usage on schema public to authenticated, service_role;
grant select on public.moedas, public.cotacoes_atuais, public.cotacoes_diarias, public.posicoes
  to authenticated;
grant select, update on public.perfis to authenticated;
grant select, insert, update, delete on public.operacoes, public.alertas,
                                        public.especialistas, public.anotacoes
  to authenticated;

-- 3) O servidor (cron, botão "Atualizar agora") pode tudo.
grant all on public.moedas, public.perfis, public.operacoes, public.alertas,
             public.cotacoes_atuais, public.cotacoes_diarias,
             public.especialistas, public.anotacoes, public.posicoes
  to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------------------------------------------------------------- moedas
drop policy if exists "logados leem moedas" on public.moedas;
create policy "logados leem moedas" on public.moedas
  for select to authenticated using (true);

-- ---------------------------------------------------------------- cotações
drop policy if exists "logados leem cotacoes atuais" on public.cotacoes_atuais;
create policy "logados leem cotacoes atuais" on public.cotacoes_atuais
  for select to authenticated using (true);

drop policy if exists "logados leem cotacoes diarias" on public.cotacoes_diarias;
create policy "logados leem cotacoes diarias" on public.cotacoes_diarias
  for select to authenticated using (true);

-- ---------------------------------------------------------------- perfis
-- (o perfil é criado pelo gatilho; o usuário só lê e edita o próprio)

drop policy if exists "le o proprio perfil" on public.perfis;
create policy "le o proprio perfil" on public.perfis
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "edita o proprio perfil" on public.perfis;
create policy "edita o proprio perfil" on public.perfis
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------- operações
drop policy if exists "dono le operacoes" on public.operacoes;
create policy "dono le operacoes" on public.operacoes
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "dono cria operacoes" on public.operacoes;
create policy "dono cria operacoes" on public.operacoes
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "dono edita operacoes" on public.operacoes;
create policy "dono edita operacoes" on public.operacoes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "dono apaga operacoes" on public.operacoes;
create policy "dono apaga operacoes" on public.operacoes
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- alertas
drop policy if exists "dono le alertas" on public.alertas;
create policy "dono le alertas" on public.alertas
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "dono cria alertas" on public.alertas;
create policy "dono cria alertas" on public.alertas
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "dono edita alertas" on public.alertas;
create policy "dono edita alertas" on public.alertas
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "dono apaga alertas" on public.alertas;
create policy "dono apaga alertas" on public.alertas
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- especialistas
drop policy if exists "logados leem especialistas" on public.especialistas;
create policy "logados leem especialistas" on public.especialistas
  for select to authenticated using (true);

drop policy if exists "dono cria especialistas" on public.especialistas;
create policy "dono cria especialistas" on public.especialistas
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "dono edita especialistas" on public.especialistas;
create policy "dono edita especialistas" on public.especialistas
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "dono apaga especialistas" on public.especialistas;
create policy "dono apaga especialistas" on public.especialistas
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- anotações
drop policy if exists "le anotacoes proprias ou compartilhadas" on public.anotacoes;
create policy "le anotacoes proprias ou compartilhadas" on public.anotacoes
  for select to authenticated
  using (user_id = (select auth.uid()) or compartilhada);

drop policy if exists "dono cria anotacoes" on public.anotacoes;
create policy "dono cria anotacoes" on public.anotacoes
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists "dono edita anotacoes" on public.anotacoes;
create policy "dono edita anotacoes" on public.anotacoes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "dono apaga anotacoes" on public.anotacoes;
create policy "dono apaga anotacoes" on public.anotacoes
  for delete to authenticated using (user_id = (select auth.uid()));

-- As funções dos gatilhos não devem ser chamadas diretamente pela API.
revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;
revoke execute on function public.validar_saldo_operacoes() from public, anon, authenticated;
revoke execute on function public.impedir_troca_de_dono() from public, anon, authenticated;
