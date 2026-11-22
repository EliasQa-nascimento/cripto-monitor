import { MOEDAS, type Moeda } from "./moedas";
import { buscarTickers, variacaoPercentual, type Buscador, type Ticker } from "./binance";
import { buscarCambioUsdBrl, type Cambio } from "./cambio";

export type Cotacao = {
  simbolo: string;
  nome: string;
  precoUsd: number;
  precoBrl: number;
  /** Variação % nas últimas 4h (null se a Binance não trouxe o par). */
  variacao4h: number | null;
  variacao24h: number | null;
  volume24hUsd: number | null;
};

export type ResultadoCotacoes = {
  cotacoes: Cotacao[];
  cambio: Cambio;
  /** Moedas da lista que a Binance não devolveu. */
  faltando: string[];
  atualizadoEm: string; // ISO
};

/**
 * Junta tickers de 4h e 24h com o câmbio. Lógica pura (sem internet), fácil de testar.
 * Pares em USDT: USDT ≈ US$ 1, então preço USD = último preço do par.
 * Par em BRL (USDTBRL): preço BRL = último preço; preço USD = BRL ÷ câmbio.
 */
export function montarCotacoes(
  moedas: readonly Moeda[],
  t4h: Map<string, Ticker>,
  t24h: Map<string, Ticker>,
  usdBrl: number,
): { cotacoes: Cotacao[]; faltando: string[] } {
  const cotacoes: Cotacao[] = [];
  const faltando: string[] = [];

  for (const m of moedas) {
    const d = t24h.get(m.par) ?? t4h.get(m.par);
    if (!d) {
      faltando.push(m.simbolo);
      continue;
    }
    const q = t4h.get(m.par);
    const emBrl = m.cotacao === "BRL";
    const precoUsd = emBrl ? d.ultimo / usdBrl : d.ultimo;
    const precoBrl = emBrl ? d.ultimo : d.ultimo * usdBrl;
    const v24 = t24h.get(m.par);

    cotacoes.push({
      simbolo: m.simbolo,
      nome: m.nome,
      precoUsd,
      precoBrl,
      variacao4h: q ? variacaoPercentual(q.abertura, q.ultimo) : null,
      variacao24h: v24 ? variacaoPercentual(v24.abertura, v24.ultimo) : null,
      volume24hUsd: v24 ? (emBrl ? v24.volumeCotacao / usdBrl : v24.volumeCotacao) : null,
    });
  }
  return { cotacoes, faltando };
}

/** Busca tudo na internet: 4h, 24h e câmbio em paralelo. */
export async function buscarCotacoes(
  buscador: Buscador = fetch,
  moedas: readonly Moeda[] = MOEDAS,
): Promise<ResultadoCotacoes> {
  const pares = moedas.map((m) => m.par);
  const [t4h, t24h, cambioAwesome] = await Promise.all([
    buscarTickers(pares, "4h", buscador),
    buscarTickers(pares, "24h", buscador),
    buscarCambioUsdBrl(buscador).catch(() => null),
  ]);

  // Se a AwesomeAPI cair, usa o USDT/BRL da própria Binance como câmbio aproximado.
  let cambio: Cambio;
  if (cambioAwesome) {
    cambio = { usdBrl: cambioAwesome, origem: "awesomeapi" };
  } else {
    const usdtBrl = t24h.get("USDTBRL")?.ultimo;
    if (!usdtBrl) throw new Error("Sem cotação do dólar (AwesomeAPI e Binance falharam)");
    cambio = { usdBrl: usdtBrl, origem: "binance-usdtbrl" };
  }

  const { cotacoes, faltando } = montarCotacoes(moedas, t4h, t24h, cambio.usdBrl);
  return { cotacoes, cambio, faltando, atualizadoEm: new Date().toISOString() };
}
