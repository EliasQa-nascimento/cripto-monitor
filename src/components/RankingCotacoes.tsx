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
  /** Histórico de 24h por símbolo para os mini gráficos (pode faltar). */
  historicos?: Record<string, number[]>;
};

/** Abas 4h/24h + lista ordenada. A aba escolhida fica na URL (?janela=24h). */
export function RankingCotacoes({ cotacoes, avisos, historicos = {} }: Props) {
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
    <section className="card-3d mt-4 overflow-hidden" aria-labelledby="titulo-ranking">
      <div className="flex flex-wrap items-end justify-between gap-x-4 border-b border-[var(--borda)] px-3 sm:px-4">
        <h2 id="titulo-ranking" className="py-3 text-base font-bold">
          Ranking por variação
        </h2>
        <div role="tablist" aria-label="Janela do ranking" className="flex gap-5">
          {JANELAS.map((j) => (
            <button
              key={j}
              type="button"
              role="tab"
              id={`aba-${j}`}
              aria-selected={j === janela}
              aria-controls="lista-ranking"
              className="aba-texto"
              onClick={() => escolher(j)}
            >
              {j}
            </button>
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="grid grid-cols-[minmax(0,1fr)_auto_5.5rem] gap-x-3 px-3 pt-3 pb-1 text-xs text-texto-suave sm:px-4"
      >
        <span>Moeda</span>
        <span className="text-right">Preço</span>
        <span className="text-right">Var. {janela}</span>
      </div>

      <ul id="lista-ranking" role="tabpanel" aria-labelledby={`aba-${janela}`} data-janela={janela}>
        {ranking.map((c, i) => (
          <CartaoMoeda
            key={c.simbolo}
            cotacao={c}
            posicao={i + 1}
            janelaEmDestaque={janela}
            aConfirmar={avisos[c.simbolo]}
            serie24h={historicos[c.simbolo]}
          />
        ))}
      </ul>
    </section>
  );
}
