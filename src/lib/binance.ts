/**
 * Busca cotações na API pública de dados da Binance (sem chave, só leitura).
 * Usa data-api.binance.vision, que não bloqueia servidores dos EUA (erro 451),
 * ao contrário de api.binance.com. Ver PROJETO.md, seção 9 (riscos).
 */
export const BINANCE_BASE = "https://data-api.binance.vision";

export type Janela = "4h" | "24h";

export type Ticker = {
  par: string;
  /** Preço no início da janela. */
  abertura: number;
  /** Último preço negociado. */
  ultimo: number;
  /** Volume negociado na moeda de cotação (USDT ou BRL) dentro da janela. */
  volumeCotacao: number;
};

export type Buscador = typeof fetch;

export function urlTickers(pares: readonly string[], janela: Janela): string {
  const simbolos = encodeURIComponent(JSON.stringify(pares));
  // type=MINI traz só o essencial (abertura, último, volume): resposta menor.
  return janela === "24h"
    ? `${BINANCE_BASE}/api/v3/ticker/24hr?type=MINI&symbols=${simbolos}`
    : `${BINANCE_BASE}/api/v3/ticker?type=MINI&windowSize=4h&symbols=${simbolos}`;
}

type TickerBruto = { symbol: string; openPrice: string; lastPrice: string; quoteVolume: string };

/** Converte a resposta da Binance (números em texto) para um mapa par → Ticker. */
export function interpretarTickers(json: unknown): Map<string, Ticker> {
  if (!Array.isArray(json)) {
    throw new Error("Resposta inesperada da Binance");
  }
  const mapa = new Map<string, Ticker>();
  for (const item of json as TickerBruto[]) {
    const abertura = Number(item.openPrice);
    const ultimo = Number(item.lastPrice);
    if (!item.symbol || !Number.isFinite(abertura) || !Number.isFinite(ultimo)) continue;
    mapa.set(item.symbol, {
      par: item.symbol,
      abertura,
      ultimo,
      volumeCotacao: Number(item.quoteVolume) || 0,
    });
  }
  return mapa;
}

/** Busca todos os pares numa chamada só (evita estourar o limite da API). */
export async function buscarTickers(
  pares: readonly string[],
  janela: Janela,
  buscador: Buscador = fetch,
): Promise<Map<string, Ticker>> {
  const resp = await buscador(urlTickers(pares, janela), {
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!resp.ok) {
    throw new Error(`Binance respondeu ${resp.status}`);
  }
  return interpretarTickers(await resp.json());
}

/** Variação % entre abertura e último preço. null se não der para calcular. */
export function variacaoPercentual(abertura: number, ultimo: number): number | null {
  if (!abertura) return null;
  return (ultimo / abertura - 1) * 100;
}
