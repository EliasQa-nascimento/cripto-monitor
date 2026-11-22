/**
 * Carteira (F4): validação das operações e cálculo de posição, preço médio e lucro.
 * Lógica pura (sem banco nem internet), testada em tests/unit/carteira.test.ts.
 *
 * Preço médio = custo médio ponderado das COMPRAS (igual à visão `posicoes` do banco).
 * Vendas reduzem a quantidade, mas não mudam o preço médio.
 */
import { buscarMoeda } from "./moedas";

export type TipoOperacao = "compra" | "venda";

export type Operacao = {
  id: string;
  simbolo: string;
  tipo: TipoOperacao;
  quantidade: number;
  precoUsd: number;
  /** "AAAA-MM-DD" */
  data: string;
  observacao: string | null;
};

export type Posicao = {
  simbolo: string;
  quantidade: number;
  precoMedioUsd: number;
  /** quantidade × preço médio */
  custoUsd: number;
  precoAtualUsd: number | null;
  valorAtualUsd: number | null;
  valorAtualBrl: number | null;
  /** Lucro/prejuízo do que ainda está na carteira (não realizado). */
  lucroUsd: number | null;
  lucroPct: number | null;
  /** Lucro/prejuízo já embolsado nas vendas. */
  lucroRealizadoUsd: number;
};

export type Resumo = {
  custoUsd: number;
  valorAtualUsd: number | null;
  valorAtualBrl: number | null;
  lucroUsd: number | null;
  lucroPct: number | null;
  lucroRealizadoUsd: number;
};

/** Evita sobras como 0.30000000000000004 ao somar e subtrair quantidades. */
const QUASE_ZERO = 1e-9;

export function calcularPosicoes(
  operacoes: readonly Operacao[],
  precosUsd: ReadonlyMap<string, number>,
  usdBrl: number | null,
): Posicao[] {
  const porMoeda = new Map<string, Operacao[]>();
  for (const op of operacoes) {
    const lista = porMoeda.get(op.simbolo) ?? [];
    lista.push(op);
    porMoeda.set(op.simbolo, lista);
  }

  const posicoes: Posicao[] = [];
  for (const [simbolo, ops] of porMoeda) {
    let comprado = 0;
    let custoCompras = 0;
    let vendido = 0;
    let receitaVendas = 0;
    for (const op of ops) {
      if (op.tipo === "compra") {
        comprado += op.quantidade;
        custoCompras += op.quantidade * op.precoUsd;
      } else {
        vendido += op.quantidade;
        receitaVendas += op.quantidade * op.precoUsd;
      }
    }

    const precoMedioUsd = comprado > 0 ? custoCompras / comprado : 0;
    let quantidade = comprado - vendido;
    if (Math.abs(quantidade) < QUASE_ZERO) quantidade = 0;
    const lucroRealizadoUsd = receitaVendas - vendido * precoMedioUsd;

    const custoUsd = quantidade * precoMedioUsd;
    const precoAtualUsd = precosUsd.get(simbolo) ?? null;
    const valorAtualUsd = precoAtualUsd === null ? null : quantidade * precoAtualUsd;
    const valorAtualBrl = valorAtualUsd === null || usdBrl === null ? null : valorAtualUsd * usdBrl;
    const lucroUsd = valorAtualUsd === null ? null : valorAtualUsd - custoUsd;
    const lucroPct = lucroUsd === null || custoUsd === 0 ? null : (lucroUsd / custoUsd) * 100;

    posicoes.push({
      simbolo,
      quantidade,
      precoMedioUsd,
      custoUsd,
      precoAtualUsd,
      valorAtualUsd,
      valorAtualBrl,
      lucroUsd,
      lucroPct,
      lucroRealizadoUsd,
    });
  }

  // Maior valor investido primeiro; zeradas (só histórico) no fim.
  return posicoes.sort(
    (a, b) =>
      Number(b.quantidade > 0) - Number(a.quantidade > 0) ||
      b.custoUsd - a.custoUsd ||
      a.simbolo.localeCompare(b.simbolo),
  );
}

export function resumirCarteira(posicoes: readonly Posicao[]): Resumo {
  const abertas = posicoes.filter((p) => p.quantidade > 0);
  const custoUsd = abertas.reduce((s, p) => s + p.custoUsd, 0);
  const lucroRealizadoUsd = posicoes.reduce((s, p) => s + p.lucroRealizadoUsd, 0);

  // Se faltar o preço de alguma moeda aberta, não dá para somar o valor atual com honestidade.
  const faltaPreco = abertas.some((p) => p.valorAtualUsd === null);
  const valorAtualUsd = faltaPreco ? null : abertas.reduce((s, p) => s + (p.valorAtualUsd ?? 0), 0);
  const faltaBrl = faltaPreco || abertas.some((p) => p.valorAtualBrl === null);
  const valorAtualBrl = faltaBrl ? null : abertas.reduce((s, p) => s + (p.valorAtualBrl ?? 0), 0);
  const lucroUsd = valorAtualUsd === null ? null : valorAtualUsd - custoUsd;
  const lucroPct = lucroUsd === null || custoUsd === 0 ? null : (lucroUsd / custoUsd) * 100;

  return { custoUsd, valorAtualUsd, valorAtualBrl, lucroUsd, lucroPct, lucroRealizadoUsd };
}

// ------------------------------------------------------------------ formulário

/**
 * Lê número digitado do jeito brasileiro ou americano:
 * "0,5" → 0.5 · "1.234,56" → 1234.56 · "1234.56" → 1234.56.
 * Devolve null se não for um número.
 */
export function lerNumero(texto: string): number | null {
  let t = texto.trim().replace(/\s/g, "").replace(/^US\$/i, "").replace(/^\$/, "");
  if (!t) return null;
  if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
  else if (t.includes(",")) t = t.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** "AAAA-MM-DD" de hoje no horário de Brasília. */
export function hojeEmSaoPaulo(agora: Date = new Date()): string {
  return agora.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export type NovaOperacao = Omit<Operacao, "id">;

export function validarOperacao(
  campos: {
    simbolo: string;
    tipo: string;
    quantidade: string;
    precoUsd: string;
    data: string;
    observacao: string;
  },
  hoje: string,
): { ok: true; operacao: NovaOperacao } | { ok: false; erro: string } {
  const moeda = buscarMoeda(campos.simbolo);
  if (!moeda) return { ok: false, erro: "Escolha uma moeda da lista." };
  if (campos.tipo !== "compra" && campos.tipo !== "venda") {
    return { ok: false, erro: "Escolha se é compra ou venda." };
  }

  const quantidade = lerNumero(campos.quantidade);
  if (quantidade === null || quantidade <= 0) {
    return { ok: false, erro: "Digite uma quantidade maior que zero (ex.: 0,5)." };
  }
  const precoUsd = lerNumero(campos.precoUsd);
  if (precoUsd === null || precoUsd <= 0) {
    return { ok: false, erro: "Digite o preço pago em dólar, maior que zero (ex.: 65000)." };
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(campos.data) || Number.isNaN(Date.parse(campos.data))) {
    return { ok: false, erro: "Escolha a data da operação." };
  }
  if (campos.data > hoje) return { ok: false, erro: "A data não pode ser no futuro." };
  if (campos.data < "2009-01-01") return { ok: false, erro: "Confira a data: está antiga demais." };

  const observacao = campos.observacao.trim();
  if (observacao.length > 500) {
    return { ok: false, erro: "A observação pode ter no máximo 500 caracteres." };
  }

  return {
    ok: true,
    operacao: {
      simbolo: moeda.simbolo,
      tipo: campos.tipo,
      quantidade,
      precoUsd,
      data: campos.data,
      observacao: observacao || null,
    },
  };
}

/** Traduz o erro do banco para uma frase. A regra de saldo é garantida pelo gatilho do banco. */
export function mensagemErroOperacao(
  erro: { hint?: string | null; message?: string } | null,
  simbolo: string,
): string {
  if (erro?.hint === "saldo_insuficiente" || /saldo insuficiente/i.test(erro?.message ?? "")) {
    return `Você não tem ${simbolo} suficiente para essa venda. Confira as compras registradas.`;
  }
  return "Não foi possível salvar agora. Tente de novo em instantes.";
}
