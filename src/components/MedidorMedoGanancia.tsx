import { connection } from "next/server";
import { obterUsuario } from "@/lib/auth";
import { buscarMedoGanancia, type Faixa } from "@/lib/medo-ganancia";

/** Trechos do meio-círculo (de 0 a 100) com a cor de cada faixa. */
const TRECHOS: { de: number; ate: number; cor: string }[] = [
  { de: 0, ate: 25, cor: "var(--cor-queda)" },
  { de: 25, ate: 47, cor: "#f0884a" },
  { de: 47, ate: 55, cor: "var(--cor-primaria)" },
  { de: 55, ate: 76, cor: "#9ccc65" },
  { de: 76, ate: 100, cor: "var(--cor-alta)" },
];

const COR_TEXTO: Record<Faixa, string> = {
  "medo-extremo": "text-queda",
  medo: "text-[#f0884a]",
  neutro: "text-primaria",
  ganancia: "text-[#9ccc65]",
  "ganancia-extrema": "text-alta",
};

const CX = 100;
const CY = 100;
const RAIO = 80;

/** Ponto do meio-círculo para um valor de 0 (esquerda) a 100 (direita). */
function ponto(valor: number, raio = RAIO) {
  const angulo = Math.PI * (1 - valor / 100);
  return { x: CX + raio * Math.cos(angulo), y: CY - raio * Math.sin(angulo) };
}

function arco(de: number, ate: number) {
  const a = ponto(de + 0.8);
  const b = ponto(ate - 0.8);
  return `M${a.x.toFixed(2)},${a.y.toFixed(2)} A${RAIO},${RAIO} 0 0 1 ${b.x.toFixed(2)},${b.y.toFixed(2)}`;
}

/** Cartão "Medo e Ganância" do Início. Some se a API não responder. */
export async function MedidorMedoGanancia() {
  await connection();
  await obterUsuario(); // 2ª trava.
  const indice = await buscarMedoGanancia();
  if (!indice) return null;

  const marca = ponto(indice.valor);
  const ponta = ponto(indice.valor, RAIO - 22);
  const diferenca = indice.ontem === null ? null : indice.valor - indice.ontem;

  return (
    <section
      aria-labelledby="titulo-medo"
      className="card-3d mt-4 flex items-center gap-4 p-4 sm:gap-6"
      data-testid="medo-ganancia"
      data-valor={indice.valor}
    >
      <svg
        viewBox="0 0 200 112"
        className="w-36 shrink-0 sm:w-44"
        role="img"
        aria-label={`Índice ${indice.valor} de 100: ${indice.rotulo}`}
      >
        {TRECHOS.map((t) => (
          <path key={t.de} d={arco(t.de, t.ate)} fill="none" stroke={t.cor} strokeWidth="14" strokeLinecap="round" />
        ))}
        <line x1={CX} y1={CY} x2={ponta.x} y2={ponta.y} stroke="var(--cor-texto)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={CX} cy={CY} r="5" fill="var(--cor-texto)" />
        <circle cx={marca.x} cy={marca.y} r="9" fill="var(--cor-fundo)" stroke="var(--cor-texto)" strokeWidth="3" />
      </svg>

      <div className="min-w-0">
        <h2 id="titulo-medo" className="text-sm text-texto-suave">
          Medo e Ganância do mercado
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="text-4xl font-bold tabular-nums">{indice.valor}</span>
          <span className={`text-lg font-bold ${COR_TEXTO[indice.faixa]}`}>{indice.rotulo}</span>
        </p>
        {indice.ontem !== null && diferenca !== null && (
          <p className="text-xs text-texto-suave tabular-nums">
            Ontem: {indice.ontem}
            {diferenca !== 0 && ` (${diferenca > 0 ? "+" : ""}${diferenca})`}
          </p>
        )}
        <p className="mt-1 text-xs text-texto-suave">
          0 = medo extremo · 100 = ganância extrema. Termômetro do humor do mercado, não é recomendação.
        </p>
        <p className="mt-1 text-xs text-texto-suave">
          Fonte:{" "}
          <a
            href="https://alternative.me/crypto/fear-and-greed-index/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-primaria"
          >
            alternative.me
          </a>
        </p>
      </div>
    </section>
  );
}

/** Espaço reservado enquanto carrega (evita a tela "pular"). */
export function MedidorMedoGananciaCarregando() {
  return <div aria-hidden="true" className="card-3d mt-4 h-[120px] opacity-60" />;
}
