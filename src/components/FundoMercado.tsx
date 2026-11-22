/**
 * Fundo decorativo da tela de login: gráfico de velas (verde/vermelho), linha de média
 * e moedas flutuando. Tudo em SVG gerado aqui (sem imagem externa), com números
 * pseudoaleatórios de semente fixa para o servidor e o navegador desenharem igual.
 */

const LARGURA = 1600;
const ALTURA = 800;
const QTD_VELAS = 64;

/** Gerador simples com semente fixa (sempre o mesmo desenho). */
function gerador(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

type Vela = { x: number; abre: number; fecha: number; max: number; min: number };

function criarVelas(): Vela[] {
  const aleatorio = gerador(42);
  const passo = LARGURA / QTD_VELAS;
  const velas: Vela[] = [];
  let preco = ALTURA * 0.6;
  for (let i = 0; i < QTD_VELAS; i++) {
    // Tendência leve de alta com ondas, para parecer um gráfico de verdade.
    const tendencia = -2.2 + Math.sin(i / 6) * 9;
    const abre = preco;
    const fecha = Math.min(ALTURA * 0.85, Math.max(ALTURA * 0.2, abre + tendencia + (aleatorio() - 0.5) * 70));
    const max = Math.min(abre, fecha) - aleatorio() * 35;
    const min = Math.max(abre, fecha) + aleatorio() * 35;
    velas.push({ x: i * passo + passo / 2, abre, fecha, max, min });
    preco = fecha;
  }
  return velas;
}

const VELAS = criarVelas();
const LARGURA_VELA = (LARGURA / QTD_VELAS) * 0.55;

/** Média móvel de 8 velas, desenhada como linha. */
const MEDIA = VELAS.map((v, i) => {
  const janela = VELAS.slice(Math.max(0, i - 7), i + 1);
  const y = janela.reduce((soma, j) => soma + (j.abre + j.fecha) / 2, 0) / janela.length;
  return `${i === 0 ? "M" : "L"}${v.x.toFixed(1)},${y.toFixed(1)}`;
}).join(" ");

/** Posições em % da tela; nos cantos para não ficar atrás do título nem do cartão. */
const MOEDAS = [
  { rotulo: "₿", x: 8, y: 7, tamanho: 64, atraso: "0s" },
  { rotulo: "Ξ", x: 92, y: 12, tamanho: 52, atraso: "-2s" },
  { rotulo: "SOL", x: 7, y: 93, tamanho: 50, atraso: "-4s" },
  { rotulo: "BNB", x: 92, y: 90, tamanho: 58, atraso: "-1s" },
];

/** Estilo das moedas: douradas, flutuando devagar (desliga com "reduzir movimento"). */
const CSS_MOEDAS = `
@keyframes flutuar { 50% { transform: translate(-50%, calc(-50% - 14px)) rotate(8deg); } }
.moeda-fundo {
  transform: translate(-50%, -50%);
  color: #181a20;
  background: radial-gradient(circle at 30% 30%, #ffe27a, #f0b90b 55%, #c99400);
  box-shadow: 0 0 40px rgb(240 185 11 / 0.4), inset 0 -4px 8px rgb(0 0 0 / 0.25);
  opacity: 0.8;
  animation: flutuar 7s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) { .moeda-fundo { animation: none; } }
`;

export function FundoMercado() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <style>{CSS_MOEDAS}</style>
      <svg
        className="absolute inset-x-0 bottom-0 h-[38%] w-full opacity-80 sm:inset-0 sm:h-full"
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Grade horizontal discreta. */}
        {[0.2, 0.4, 0.6, 0.8].map((f) => (
          <line key={f} x1="0" x2={LARGURA} y1={ALTURA * f} y2={ALTURA * f} stroke="#ffffff" strokeOpacity="0.04" />
        ))}
        {VELAS.map((v, i) => {
          const alta = v.fecha < v.abre; // y menor = preço maior
          const cor = alta ? "var(--cor-alta)" : "var(--cor-queda)";
          const topo = Math.min(v.abre, v.fecha);
          return (
            <g key={i} opacity="0.7">
              <line x1={v.x} x2={v.x} y1={v.max} y2={v.min} stroke={cor} strokeWidth="2" />
              <rect
                x={v.x - LARGURA_VELA / 2}
                y={topo}
                width={LARGURA_VELA}
                height={Math.max(3, Math.abs(v.fecha - v.abre))}
                fill={cor}
              />
            </g>
          );
        })}
        <path d={MEDIA} fill="none" stroke="var(--cor-primaria)" strokeOpacity="0.55" strokeWidth="3" />
      </svg>

      {MOEDAS.map((m) => (
        <span
          key={m.rotulo}
          className="moeda-fundo absolute flex items-center justify-center rounded-full font-black"
          style={{
            // clamp: no celular a moeda não fica cortada pela borda da tela.
            left: `clamp(${m.tamanho / 2 + 8}px, ${m.x}%, calc(100% - ${m.tamanho / 2 + 8}px))`,
            top: `clamp(${m.tamanho / 2 + 8}px, ${m.y}%, calc(100% - ${m.tamanho / 2 + 8}px))`,
            width: m.tamanho,
            height: m.tamanho,
            fontSize: m.rotulo.length > 1 ? m.tamanho * 0.28 : m.tamanho * 0.5,
            animationDelay: m.atraso,
          }}
        >
          {m.rotulo}
        </span>
      ))}

      {/* Escurece o centro e as bordas para o cartão de login ficar legível. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgb(20 22 27 / 0.55) 0%, rgb(20 22 27 / 0.15) 60%, rgb(20 22 27 / 0.6) 100%)",
        }}
      />
    </div>
  );
}
