-- =====================================================================
-- VERIFICAÇÃO: rode depois das 3 migrações para conferir se deu tudo certo.
-- Cada linha deve mostrar "OK". Se alguma mostrar "FALTANDO", veja COMO-USAR.md.
-- =====================================================================
with esperado(item, tipo) as (
  values
    ('moedas', 'tabela'), ('perfis', 'tabela'), ('operacoes', 'tabela'),
    ('alertas', 'tabela'), ('cotacoes_atuais', 'tabela'), ('cotacoes_diarias', 'tabela'),
    ('especialistas', 'tabela'), ('anotacoes', 'tabela'), ('posicoes', 'visão')
)
select
  e.tipo,
  e.item,
  case when c.oid is null then 'FALTANDO' else 'OK' end as existe,
  case
    when e.tipo = 'visão' then '—'
    when c.relrowsecurity then 'OK'
    else 'RLS DESLIGADO!'
  end as rls,
  (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = e.item) as regras
from esperado e
left join pg_class c
  on c.relname = e.item
 and c.relnamespace = 'public'::regnamespace
order by e.tipo desc, e.item;

-- Deve mostrar 10 moedas.
select count(*) as total_moedas, string_agg(simbolo, ', ' order by simbolo) as moedas
from public.moedas;

-- Deve mostrar 1 perfil por usuário criado (Elias e Carlos).
select p.nome, u.email, p.telegram_chat_id
from public.perfis p
join auth.users u on u.id = p.id;
