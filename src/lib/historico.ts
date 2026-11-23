import { BINANCE_BASE, type Buscador } from "./binance";
import { MOEDAS } from "./moedas";

/**
 * Histórico curto para os mini gráficos (item 12): fechamento de cada hora
 * nas últimas 24h, pela API pública da Binance (klines, sem chave).
 */
export const PONTOS_24H = 25; // 25 fechamentos de 1h = 24h de linha

/** Só pares cotados em USDT: o USDTBRL mostraria o dólar em reais, não a moeda. */
export const MOEDAS_COM_HISTORICO = MOEDAS.filter((m) => m.cotacao === "USDT");

export function urlKlines(par: string): string {
  return `${BINANCE_BASE}/api/v3/klines?symbol=${encodeURIComponent(par)}&interval=1h&limit=${PONTOS_24H}`;
}

/** Cada kline é um array; o preço de fechamento é o item 4 (em texto). */
export function interpretarKlines(json: unknown): number[] {
  if (!Array.isArray(json)) throw new Error("Resposta inesperada da Binance (klines)");
  const fechamentos = json.map((k) => Number(Array.isArray(k) ? k[4] : NaN)).filter((n) => Number.isFinite(n) && n > 0);
  if (fechamentos.length < 2) throw new Error("Histórico curto demais");
  return fechamentos;
}

export type Historicos = Record<string, number[]>;

/**
 * Busca o histórico de 24h de cada moeda (uma chamada por par, em paralelo).
 * Quem falhar fica de fora: o mini gráfico daquela moeda some, o resto segue.
 */
export async function buscarHistorico24h(
  simbolos: readonly string[] = MOEDAS_COM_HISTORICO.map((m) => m.simbolo),
  buscador: Buscador = fetch,
): Promise<Historicos> {
  const moedas = MOEDAS_COM_HISTORICO.filter((m) => simbolos.includes(m.simbolo));
  const resultados = await Promise.allSettled(
    moedas.map(async (m) => {
      const resp = await buscador(urlKlines(m.par), { signal: AbortSignal.timeout(8000), cache: "no-store" });
      if (!resp.ok) throw new Error(`Binance respondeu ${resp.status}`);
      return [m.simbolo, interpretarKlines(await resp.json())] as const;
    }),
  );
  const historicos: Historicos = {};
  for (const r of resultados) if (r.status === "fulfilled") historicos[r.value[0]] = r.value[1];
  return historicos;
}

/**
 * Valor da carteira hora a hora nas últimas 24h, com as quantidades de HOJE.
 * Moeda sem histórico (ex.: USDT) entra com o preço atual fixo.
 * Devolve null se não houver nenhuma moeda com histórico.
 */
export function serieDaCarteira(
  posicoes: readonly { simbolo: string; quantidade: number; precoAtualUsd: number | null }[],
  historicos: Historicos,
): number[] | null {
  const abertas = posicoes.filter((p) => p.quantidade > 0);
  const comHistorico = abertas.filter((p) => historicos[p.simbolo]?.length);
  if (comHistorico.length === 0) return null;

  // Alinha pelo fim (a hora mais recente), usando o menor histórico.
  const tamanho = Math.min(...comHistorico.map((p) => historicos[p.simbolo].length));
  const serie: number[] = [];
  for (let i = 0; i < tamanho; i++) {
    let total = 0;
    for (const p of abertas) {
      const h = historicos[p.simbolo];
      const preco = h?.length ? h[h.length - tamanho + i] : (p.precoAtualUsd ?? 0);
      total += p.quantidade * preco;
    }
    serie.push(total);
  }
  return serie;
}
