import type { Buscador } from "./binance";

/**
 * Índice "Medo e Ganância" (Fear & Greed) do mercado cripto, da alternative.me
 * (sem chave). Vai de 0 (medo extremo) a 100 (ganância extrema); muda 1x por dia.
 */
export const MEDO_GANANCIA_URL = "https://api.alternative.me/fng/?limit=2";

export type Faixa = "medo-extremo" | "medo" | "neutro" | "ganancia" | "ganancia-extrema";

export type MedoGanancia = {
  valor: number;
  /** Valor do dia anterior (null se a API não mandar). */
  ontem: number | null;
  faixa: Faixa;
  rotulo: string;
};

export const ROTULOS: Record<Faixa, string> = {
  "medo-extremo": "Medo extremo",
  medo: "Medo",
  neutro: "Neutro",
  ganancia: "Ganância",
  "ganancia-extrema": "Ganância extrema",
};

const DA_API: Record<string, Faixa> = {
  "extreme fear": "medo-extremo",
  fear: "medo",
  neutral: "neutro",
  greed: "ganancia",
  "extreme greed": "ganancia-extrema",
};

/** Faixa pelo número, caso a API mande um texto desconhecido (limites da alternative.me). */
export function faixaPorValor(valor: number): Faixa {
  if (valor < 25) return "medo-extremo";
  if (valor < 47) return "medo";
  if (valor < 55) return "neutro";
  if (valor < 76) return "ganancia";
  return "ganancia-extrema";
}

function numero(v: unknown): number | null {
  const n = Number(v);
  return v !== undefined && v !== null && v !== "" && Number.isFinite(n) && n >= 0 && n <= 100
    ? Math.round(n)
    : null;
}

export function interpretarMedoGanancia(json: unknown): MedoGanancia {
  const dados = (json as { data?: { value?: unknown; value_classification?: unknown }[] })?.data;
  const hoje = Array.isArray(dados) ? dados[0] : undefined;
  const valor = numero(hoje?.value);
  if (valor === null) throw new Error("Resposta inesperada da alternative.me");

  const texto = String(hoje?.value_classification ?? "").trim().toLowerCase();
  const faixa = DA_API[texto] ?? faixaPorValor(valor);
  return { valor, ontem: numero(dados?.[1]?.value), faixa, rotulo: ROTULOS[faixa] };
}

/** Busca o índice. Devolve null se a API falhar: o medidor some sem quebrar a tela. */
export async function buscarMedoGanancia(buscador: Buscador = fetch): Promise<MedoGanancia | null> {
  try {
    const resp = await buscador(MEDO_GANANCIA_URL, { signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!resp.ok) return null;
    return interpretarMedoGanancia(await resp.json());
  } catch {
    return null;
  }
}
