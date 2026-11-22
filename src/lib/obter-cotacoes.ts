import { buscarCotacoes, type ResultadoCotacoes } from "./cotacoes";
import type { Buscador } from "./binance";

export type EstadoCotacoes =
  | { tipo: "ok"; dados: ResultadoCotacoes }
  | { tipo: "desatualizado"; dados: ResultadoCotacoes; erro: string }
  | { tipo: "erro"; erro: string };

/**
 * Última resposta boa, guardada na memória do servidor.
 * Se a API cair, a tela mostra estes dados com o aviso "podem estar desatualizados" (F1).
 * TODO Etapa 7: guardar também em `cotacoes_atuais` no Supabase, porque a memória
 * se perde quando o servidor reinicia (na Vercel isso acontece com frequência).
 */
let ultimaBoa: ResultadoCotacoes | null = null;

export async function obterCotacoes(buscador: Buscador = fetch): Promise<EstadoCotacoes> {
  try {
    const dados = await buscarCotacoes(buscador);
    ultimaBoa = dados;
    return { tipo: "ok", dados };
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    console.error("[cotacoes] falha ao buscar:", erro);
    if (ultimaBoa) return { tipo: "desatualizado", dados: ultimaBoa, erro };
    return { tipo: "erro", erro };
  }
}

/** Só para testes. */
export function _limparMemoriaCotacoes() {
  ultimaBoa = null;
}
