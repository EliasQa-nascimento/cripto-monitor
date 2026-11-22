-- =====================================================================
-- Cripto Monitor: 3/3 DADOS INICIAIS (lista de moedas)
-- Mesma lista de src/lib/moedas.ts. Ao trocar uma moeda lá, troque aqui também.
-- Pode rodar de novo: atualiza nome/par sem duplicar.
-- =====================================================================
insert into public.moedas (simbolo, nome, par) values
  ('BTC',   'Bitcoin',   'BTCUSDT'),
  ('ETH',   'Ethereum',  'ETHUSDT'),
  ('SOL',   'Solana',    'SOLUSDT'),
  ('AAVE',  'Aave',      'AAVEUSDT'),
  ('BNB',   'BNB',       'BNBUSDT'),
  ('AVAX',  'Avalanche', 'AVAXUSDT'),
  ('ZEC',   'Zcash',     'ZECUSDT'),
  ('HYPER', 'Hyperlane', 'HYPERUSDT'),  -- a confirmar com o Carlos (HYPER ou HYPE?)
  ('UNI',   'Uniswap',   'UNIUSDT'),
  ('USDT',  'Tether',    'USDTBRL')
on conflict (simbolo) do update
  set nome = excluded.nome,
      par = excluded.par,
      ativa = true;
