type Props = {
  valores: readonly number[] | undefined | null;
  largura?: number;
  altura?: number;
  className?: string;
};

/**
 * Mini gráfico de linha (sparkline): verde se terminou acima do início, vermelho se abaixo.
 * Decorativo (aria-hidden): a variação em texto já está ao lado.
 */
export function MiniGrafico({ valores, largura = 64, altura = 24, className = "" }: Props) {
  if (!valores || valores.length < 2) return null;

  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const faixa = max - min || 1;
  const margem = 2;
  const pontos = valores
    .map((v, i) => {
      const x = (i / (valores.length - 1)) * largura;
      const y = margem + (1 - (v - min) / faixa) * (altura - margem * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const subiu = valores[valores.length - 1] >= valores[0];
  const cor = subiu ? "var(--cor-alta)" : "var(--cor-queda)";

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${largura} ${altura}`}
      width={largura}
      height={altura}
      className={className}
      data-testid="mini-grafico"
      preserveAspectRatio="none"
    >
      <polyline
        points={`0,${altura} ${pontos} ${largura},${altura}`}
        fill={cor}
        fillOpacity="0.12"
        stroke="none"
      />
      <polyline
        points={pontos}
        fill="none"
        stroke={cor}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
