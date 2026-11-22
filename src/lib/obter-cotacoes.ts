import { buscarCotacoes, type ResultadoCotacoes } from "./cotacoes";
import type { Buscador } from "./binance";

export type EstadoCotacoes =
  | { tipo: "ok"; dados: ResultadoCotacoes }
  | { tipo: "desatualizado"; dados: ResultadoCotacoes; erro: string }
  | { tipo: "erro"; erro: string };

/** Onde guardar/ler a última cotação boa fora da memória (o banco, no servidor). */
export type Reserva = {
  salvar?: (dados: ResultadoCotacoes) => void;
  carregar?: () => Promise<ResultadoCotacoes | null>;
};

/**
 * Última resposta boa, guardada na memória do servidor (o caminho mais rápido).
 * A `reserva` (banco) cobre o caso de o servidor ter reiniciado, comum na Vercel.
 */
let ultimaBoa: ResultadoCotacoes | null = null;

export async function obterCotacoes(
  buscador: Buscador = fetch,
  reserva: Reserva = {},
): Promise<EstadoCotacoes> {
  try {
    const dados = await buscarCotacoes(buscador);
    ultimaBoa = dados;
    reserva.salvar?.(dados);
    return { tipo: "ok", dados };
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    console.error("[cotacoes] falha ao buscar:", erro);
    if (ultimaBoa) return { tipo: "desatualizado", dados: ultimaBoa, erro };
    try {
      const salvas = await reserva.carregar?.();
      if (salvas) return { tipo: "desatualizado", dados: salvas, erro };
    } catch (e2) {
      console.error("[cotacoes] falha ao ler a reserva:", e2 instanceof Error ? e2.message : e2);
    }
    return { tipo: "erro", erro };
  }
}

/** Só para testes. */
export function _limparMemoriaCotacoes() {
  ultimaBoa = null;
}
