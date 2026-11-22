import type { Janela } from "./binance";
import type { Cotacao } from "./cotacoes";

export const JANELAS: readonly Janela[] = ["4h", "24h"];
export const JANELA_PADRAO: Janela = "4h";

/** Lê a janela da URL (?janela=24h). Qualquer valor estranho vira a padrão. */
export function lerJanela(valor: string | null | undefined): Janela {
  return JANELAS.includes(valor as Janela) ? (valor as Janela) : JANELA_PADRAO;
}

function variacaoDa(c: Cotacao, janela: Janela): number | null {
  return janela === "4h" ? c.variacao4h : c.variacao24h;
}

/**
 * Ordena as moedas pela variação da janela: maior alta primeiro.
 * Sem dado (null) vai para o fim. Empate desempata pelo símbolo (A→Z).
 * Não altera a lista original.
 */
export function ordenarRanking(cotacoes: readonly Cotacao[], janela: Janela): Cotacao[] {
  return [...cotacoes].sort((a, b) => {
    const va = variacaoDa(a, janela);
    const vb = variacaoDa(b, janela);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) return vb - va;
    return a.simbolo.localeCompare(b.simbolo);
  });
}
