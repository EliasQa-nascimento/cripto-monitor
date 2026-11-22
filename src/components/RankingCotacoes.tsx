"use client";

import { useSearchParams } from "next/navigation";
import type { Janela } from "@/lib/binance";
import type { Cotacao } from "@/lib/cotacoes";
import { JANELAS, lerJanela, ordenarRanking } from "@/lib/ranking";
import { CartaoMoeda } from "./CartaoMoeda";

type Props = {
  cotacoes: Cotacao[];
  /** Avisos "a confirmar" por símbolo (vem de MOEDAS). */
  avisos: Record<string, string | undefined>;
};

/** Abas 4h/24h + lista ordenada. A aba escolhida fica na URL (?janela=24h). */
export function RankingCotacoes({ cotacoes, avisos }: Props) {
  const parametros = useSearchParams();
  const janela = lerJanela(parametros.get("janela"));
  const ranking = ordenarRanking(cotacoes, janela);

  function escolher(nova: Janela) {
    const p = new URLSearchParams(parametros.toString());
    p.set("janela", nova);
    // Só troca a URL: a ordenação é feita aqui, sem buscar a Binance de novo.
    window.history.replaceState(null, "", `?${p.toString()}`);
  }

  return (
    <section className="mt-6" aria-labelledby="titulo-ranking">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titulo-ranking" className="text-xl font-bold">
          Ranking por variação
        </h2>
        <div role="tablist" aria-label="Janela do ranking" className="flex gap-3">
          {JANELAS.map((j) => (
            <button
              key={j}
              type="button"
              role="tab"
              id={`aba-${j}`}
              aria-selected={j === janela}
              aria-controls="lista-ranking"
              className="aba-3d"
              onClick={() => escolher(j)}
            >
              {j}
            </button>
          ))}
        </div>
      </div>

      <ul
        id="lista-ranking"
        role="tabpanel"
        aria-labelledby={`aba-${janela}`}
        className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        data-janela={janela}
      >
        {ranking.map((c, i) => (
          <CartaoMoeda
            key={c.simbolo}
            cotacao={c}
            posicao={i + 1}
            janelaEmDestaque={janela}
            aConfirmar={avisos[c.simbolo]}
          />
        ))}
      </ul>
    </section>
  );
}
