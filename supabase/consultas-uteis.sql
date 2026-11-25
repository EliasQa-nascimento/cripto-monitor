-- =====================================================================
-- CONSULTAS ÚTEIS: copie só o bloco que precisar para o SQL Editor.
-- ATENÇÃO: no SQL Editor você é administrador e o RLS NÃO filtra nada:
-- você vê os dados de todos os usuários. Por isso as consultas filtram por e-mail.
-- Troque 'seu-email@exemplo.com' pelo e-mail de verdade.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1) Ver os usuários e o id de cada um
-- ---------------------------------------------------------------------
select u.id, u.email, p.nome, p.telegram_chat_id, u.created_at
from auth.users u
left join public.perfis p on p.id = u.id
order by u.created_at;


-- ---------------------------------------------------------------------
-- 2) Mudar o nome que aparece no app
-- ---------------------------------------------------------------------
update public.perfis
set nome = 'Elias'
where id = (select id from auth.users where email = 'seu-email@exemplo.com');


-- ---------------------------------------------------------------------
-- 3) Todas as operações de uma pessoa (mais recentes primeiro)
-- ---------------------------------------------------------------------
select o.data_operacao, o.simbolo, o.tipo, o.quantidade, o.preco_usd,
       o.quantidade * o.preco_usd as total_usd, o.observacao, o.id
from public.operacoes o
join auth.users u on u.id = o.user_id
where u.email = 'seu-email@exemplo.com'
order by o.data_operacao desc, o.criado_em desc;


-- ---------------------------------------------------------------------
-- 4) Posição por moeda (quantidade e preço médio) de uma pessoa
-- ---------------------------------------------------------------------
select p.simbolo, p.quantidade, round(p.preco_medio_usd, 4) as preco_medio_usd,
       p.total_comprado, p.total_vendido, p.num_operacoes
from public.posicoes p
join auth.users u on u.id = p.user_id
where u.email = 'seu-email@exemplo.com'
  and p.quantidade > 0
order by p.simbolo;


-- ---------------------------------------------------------------------
-- 5) Posição com lucro/prejuízo usando o último preço salvo
-- ---------------------------------------------------------------------
select p.simbolo,
       p.quantidade,
       round(p.preco_medio_usd, 2)                                        as preco_medio_usd,
       round(c.preco_usd, 2)                                              as preco_atual_usd,
       round(p.quantidade * c.preco_usd, 2)                               as valor_atual_usd,
       round(p.quantidade * c.preco_brl, 2)                               as valor_atual_brl,
       round(p.quantidade * (c.preco_usd - p.preco_medio_usd), 2)         as lucro_usd,
       round((c.preco_usd / p.preco_medio_usd - 1) * 100, 2)              as lucro_pct,
       c.atualizado_em
from public.posicoes p
join auth.users u on u.id = p.user_id
left join public.cotacoes_atuais c on c.simbolo = p.simbolo
where u.email = 'seu-email@exemplo.com'
  and p.quantidade > 0
order by lucro_pct desc nulls last;


-- ---------------------------------------------------------------------
-- 6) Lançar uma compra direto pelo SQL (normalmente se usa a tela)
--    Troque moeda, quantidade, preço e data.
-- ---------------------------------------------------------------------
insert into public.operacoes (user_id, simbolo, tipo, quantidade, preco_usd, data_operacao, observacao)
values (
  (select id from auth.users where email = 'seu-email@exemplo.com'),
  'BTC', 'compra', 0.01, 95000, '2026-11-22', 'lançado pelo SQL'
);


-- ---------------------------------------------------------------------
-- 7) Apagar uma operação errada (pegue o id na consulta 3)
--    Se apagar uma compra deixar o saldo negativo, o banco recusa.
-- ---------------------------------------------------------------------
delete from public.operacoes
where id = 'COLE-O-ID-AQUI';


-- ---------------------------------------------------------------------
-- 8) Últimas cotações salvas e quando foram atualizadas
-- ---------------------------------------------------------------------
select simbolo, preco_usd, preco_brl, variacao_4h, variacao_24h, atualizado_em
from public.cotacoes_atuais
order by variacao_24h desc nulls last;


-- ---------------------------------------------------------------------
-- 9) Histórico do "retrato" das 9h de uma moeda (últimos 30 dias)
-- ---------------------------------------------------------------------
select data, preco_usd, preco_brl, variacao_24h
from public.cotacoes_diarias
where simbolo = 'BTC' and data >= current_date - 30
order by data desc;


-- ---------------------------------------------------------------------
-- 10) Alertas: pendentes e já disparados
-- ---------------------------------------------------------------------
select u.email, a.simbolo, a.direcao, a.preco_alvo_usd,
       case when a.disparado_em is null then 'aguardando' else 'disparado' end as situacao,
       a.disparado_em, a.id
from public.alertas a
join auth.users u on u.id = a.user_id
order by a.disparado_em nulls first, a.criado_em desc;


-- ---------------------------------------------------------------------
-- 11) Reativar um alerta que já disparou
-- ---------------------------------------------------------------------
update public.alertas set disparado_em = null where id = 'COLE-O-ID-AQUI';


-- ---------------------------------------------------------------------
-- 12) Gravar o chat_id do Telegram (Etapa 8 explica como descobrir o número)
-- ---------------------------------------------------------------------
update public.perfis
set telegram_chat_id = 123456789
where id = (select id from auth.users where email = 'seu-email@exemplo.com');


-- ---------------------------------------------------------------------
-- 13) Especialistas cadastrados e anotações por moeda
-- ---------------------------------------------------------------------
select e.nome, e.plataforma, e.url, e.moedas, u.email as cadastrado_por
from public.especialistas e
join auth.users u on u.id = e.user_id
order by e.nome;

select a.criado_em, a.simbolo, e.nome as especialista, a.texto,
       a.preco_usd_na_hora, a.compartilhada, u.email as autor
from public.anotacoes a
join auth.users u on u.id = a.user_id
left join public.especialistas e on e.id = a.especialista_id
order by a.criado_em desc;


-- ---------------------------------------------------------------------
-- 14) Desativar uma moeda sem apagar o histórico
--     (lembre de tirar também de src/lib/moedas.ts)
-- ---------------------------------------------------------------------
update public.moedas set ativa = false where simbolo = 'HYPER';
