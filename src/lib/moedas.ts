/**
 * Lista de moedas monitoradas: o ÚNICO lugar para trocar uma moeda.
 * Para adicionar/remover, edite este array; telas, ranking e alertas se ajustam sozinhos.
 * Os símbolos também precisam existir na tabela `moedas` do banco
 * (ver supabase/migrations/..._seed_moedas.sql) para a carteira e os alertas aceitarem a moeda.
 */
export type Moeda = {
  /** Símbolo curto exibido na tela (ex.: "BTC"). */
  simbolo: string;
  /** Nome por extenso. */
  nome: string;
  /** Par negociado na Binance usado para buscar a cotação. */
  par: string;
  /** Moeda de cotação do par: USDT (≈ dólar) ou BRL. */
  cotacao: "USDT" | "BRL";
  /** Marcação de pendência combinada com o Carlos (PROJETO.md, seção 10). */
  aConfirmar?: string;
};

export const MOEDAS: readonly Moeda[] = [
  { simbolo: "BTC", nome: "Bitcoin", par: "BTCUSDT", cotacao: "USDT" },
  { simbolo: "ETH", nome: "Ethereum", par: "ETHUSDT", cotacao: "USDT" },
  { simbolo: "SOL", nome: "Solana", par: "SOLUSDT", cotacao: "USDT" },
  { simbolo: "AAVE", nome: "Aave", par: "AAVEUSDT", cotacao: "USDT" },
  { simbolo: "BNB", nome: "BNB", par: "BNBUSDT", cotacao: "USDT" },
  { simbolo: "AVAX", nome: "Avalanche", par: "AVAXUSDT", cotacao: "USDT" },
  { simbolo: "ZEC", nome: "Zcash", par: "ZECUSDT", cotacao: "USDT" },
  {
    simbolo: "HYPER",
    nome: "Hyperlane",
    par: "HYPERUSDT",
    cotacao: "USDT",
    aConfirmar: "HYPER (Hyperlane) ou HYPE (Hyperliquid)?",
  },
  { simbolo: "UNI", nome: "Uniswap", par: "UNIUSDT", cotacao: "USDT" },
  { simbolo: "USDT", nome: "Tether", par: "USDTBRL", cotacao: "BRL" },
];

export function buscarMoeda(simbolo: string): Moeda | undefined {
  return MOEDAS.find((m) => m.simbolo === simbolo.toUpperCase());
}
