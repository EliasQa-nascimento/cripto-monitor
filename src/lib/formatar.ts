/** Casas decimais conforme o tamanho do preço (moedas baratas precisam de mais casas). */
function casas(valor: number): number {
  const v = Math.abs(valor);
  if (v >= 100) return 2;
  if (v >= 1) return 4;
  if (v >= 0.01) return 5;
  return 8;
}

export function formatarUsd(valor: number): string {
  const c = casas(valor);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Math.min(c, 2),
    maximumFractionDigits: c,
  }).format(valor);
}

export function formatarBrl(valor: number): string {
  const c = casas(valor);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: Math.min(c, 2),
    maximumFractionDigits: c,
  }).format(valor);
}

/** "+3,42%" / "-1,05%" / "0,00%". */
export function formatarPercentual(valor: number): string {
  const sinal = valor > 0 ? "+" : "";
  return `${sinal}${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

/** Quantidade de moeda: até 8 casas, sem zeros inúteis ("0,5", "1.250", "0,00012345"). */
export function formatarQuantidade(valor: number): string {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 8 });
}

/** "2026-11-20" → "20/11/2026" (sem fuso: é só a data digitada). */
export function formatarData(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export function formatarCompacto(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(valor);
}

export function formatarHorario(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
