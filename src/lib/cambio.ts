import type { Buscador } from "./binance";

/** Cotação do dólar em reais pela AwesomeAPI (sem chave). */
export const AWESOME_URL = "https://economia.awesomeapi.com.br/json/last/USD-BRL";

export type Cambio = {
  /** Quantos reais vale 1 dólar. */
  usdBrl: number;
  /** "banco" = câmbio salvo junto com a última cotação boa (reserva quando as APIs caem). */
  origem: "awesomeapi" | "binance-usdtbrl" | "banco";
};

export function interpretarCambio(json: unknown): number {
  const bid = Number((json as { USDBRL?: { bid?: string } })?.USDBRL?.bid);
  if (!Number.isFinite(bid) || bid <= 0) {
    throw new Error("Resposta inesperada da AwesomeAPI");
  }
  return bid;
}

export async function buscarCambioUsdBrl(buscador: Buscador = fetch): Promise<number> {
  const resp = await buscador(AWESOME_URL, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`AwesomeAPI respondeu ${resp.status}`);
  }
  return interpretarCambio(await resp.json());
}
