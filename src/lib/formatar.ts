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
