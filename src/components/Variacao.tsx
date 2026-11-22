import { formatarPercentual } from "@/lib/formatar";

type Props = {
  rotulo: string;
  valor: number | null;
  /** Deixa o selo maior (usado na janela que está ordenando o ranking). */
  destaque?: boolean;
};

/** Selo de variação: verde com ▲ para alta, vermelho com ▼ para queda (F1). */
export function Variacao({ rotulo, valor, destaque = false }: Props) {
  if (valor === null) {
    return (
      <span className="text-sm text-texto-suave" data-variacao={rotulo}>
        {rotulo}: sem dado
      </span>
    );
  }

  const alta = valor > 0;
  const queda = valor < 0;
  const seta = alta ? "▲" : queda ? "▼" : "•";
  const cor = alta ? "text-alta" : queda ? "text-queda" : "text-texto-suave";
  const fundo = alta
    ? "color-mix(in srgb, var(--cor-alta) 14%, transparent)"
    : queda
      ? "color-mix(in srgb, var(--cor-queda) 14%, transparent)"
      : "transparent";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold tabular-nums ${cor} ${destaque ? "text-base" : "text-sm"}`}
      style={{ background: fundo }}
      data-variacao={rotulo}
      data-valor={valor.toFixed(4)}
      aria-label={`Variação em ${rotulo}: ${formatarPercentual(valor)}`}
    >
      <span className="text-xs font-normal text-texto-suave">{rotulo}</span>
      <span aria-hidden="true">{seta}</span>
      {formatarPercentual(valor)}
    </span>
  );
}
