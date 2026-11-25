-- =====================================================================
-- Nomes de quem escreveu (item 7 do Manual de Melhorias, 25/11/2026).
-- O RLS de `perfis` só deixa cada um ler o próprio perfil, e lá também
-- fica o chat do Telegram. Esta função devolve SÓ id e nome de todos,
-- para mostrar "👥 de Carlos" nas anotações e especialistas.
-- Pode ser rodada de novo sem erro.
-- =====================================================================

create or replace function public.nomes_dos_usuarios()
returns table (id uuid, nome text)
language sql
stable
security definer
set search_path = ''
as $$
  -- Só quem está logado recebe algo (anon ganha lista vazia).
  select p.id, p.nome
  from public.perfis p
  where (select auth.uid()) is not null;
$$;

revoke all on function public.nomes_dos_usuarios() from public, anon;
grant execute on function public.nomes_dos_usuarios() to authenticated, service_role;
