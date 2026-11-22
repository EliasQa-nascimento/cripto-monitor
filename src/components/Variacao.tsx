import { formatarPercentual } from "@/lib/formatar";

type Props = {
  rotulo: string;
  valor: number | null;
  /**
   * "etiqueta": bloco preenchido verde/vermelho (a janela que ordena o ranking).
   * "texto": linha pequena colorida (a outra janela).
   */
  estilo?: "etiqueta" | "texto";
};

/** Variação: verde com ▲ para alta, vermelho com ▼ para queda (F1). */
export function Variacao({ rotulo, valor, estilo = "texto" }: Props) {
  if (valor === null) {
    return (
      <span className="text-xs text-texto-suave" data-variacao={rotulo}>
        {rotulo}: sem dado
      </span>
    );
  }

  const alta = valor > 0;
  const queda = valor < 0;
  const seta = alta ? "▲" : queda ? "▼" : "•";
  const rotuloAcessivel = `Variação em ${rotulo}: ${formatarPercentual(valor)}`;

  if (estilo === "etiqueta") {
    const fundo = alta ? "bg-alta" : queda ? "bg-queda" : "bg-superficie-2 !text-texto";
    return (
      <span
        className={`etiqueta-variacao text-sm ${fundo}`}
        data-variacao={rotulo}
        data-valor={valor.toFixed(4)}
        aria-label={rotuloAcessivel}
      >
        {formatarPercentual(valor)}
      </span>
    );
  }

  const cor = alta ? "text-alta" : queda ? "text-queda" : "text-texto-suave";
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${cor}`}
      data-variacao={rotulo}
      data-valor={valor.toFixed(4)}
      aria-label={rotuloAcessivel}
    >
      <span className="font-normal text-texto-suave">{rotulo}</span>
      <span aria-hidden="true">{seta}</span>
      {formatarPercentual(valor)}
    </span>
  );
}
