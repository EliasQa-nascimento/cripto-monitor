import Link from "next/link";
import type { Cotacao } from "@/lib/cotacoes";
import { formatarBrl, formatarCompacto, formatarUsd } from "@/lib/formatar";
import type { Janela } from "@/lib/binance";
import { MiniGrafico } from "./MiniGrafico";
import { Variacao } from "./Variacao";

type Props = {
  cotacao: Cotacao;
  posicao?: number;
  janelaEmDestaque?: Janela;
  aConfirmar?: string;
  /** Fechamentos de hora em hora nas últimas 24h (mini gráfico). */
  serie24h?: readonly number[];
};

/** Linha da tabela de cotações: moeda + mini gráfico | preço (US$ e R$) | variação em etiqueta. */
export function CartaoMoeda({ cotacao: c, posicao, janelaEmDestaque = "4h", aConfirmar, serie24h }: Props) {
  const outra: Janela = janelaEmDestaque === "4h" ? "24h" : "4h";
  const valor = (j: Janela) => (j === "4h" ? c.variacao4h : c.variacao24h);

  return (
    <li
      className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 border-b border-[var(--borda)] px-3 py-3 last:border-b-0 sm:px-4"
      data-testid="cartao-moeda"
      data-simbolo={c.simbolo}
    >
      <div className="flex min-w-0 items-center gap-3">
        {posicao !== undefined && (
          <span
            className="w-4 shrink-0 text-right text-xs tabular-nums text-texto-suave"
            aria-label={`Posição ${posicao}`}
          >
            {posicao}
          </span>
        )}
        <span
          aria-hidden="true"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-superficie-2 font-mono text-[0.65rem] font-bold text-primaria sm:flex"
        >
          {c.simbolo.slice(0, 3)}
        </span>
        <div className="min-w-0 shrink-0">
          <p className="flex items-center gap-1.5">
            <span className="text-base font-bold leading-tight">{c.simbolo}</span>
            <Link
              href={`/especialistas?moeda=${c.simbolo}`}
              className="rounded px-1 text-xs text-texto-suave hover:text-primaria"
              aria-label={`Anotações e especialistas sobre ${c.simbolo}`}
              title="Anotações"
            >
              📝
            </Link>
          </p>
          <p className="truncate text-xs text-texto-suave">
            {c.nome}
            {c.volume24hUsd !== null && (
              <span className="hidden tabular-nums sm:inline"> · Vol. US$ {formatarCompacto(c.volume24hUsd)}</span>
            )}
          </p>
          {aConfirmar && <p className="text-xs text-texto-suave">⚠️ A confirmar: {aConfirmar}</p>}
        </div>
        <MiniGrafico
          valores={serie24h}
          largura={56}
          className="pointer-events-none ml-auto hidden w-12 min-w-0 shrink min-[360px]:block sm:w-16"
        />
      </div>

      <div className="text-right">
        <p className="text-sm font-bold tabular-nums sm:text-base" data-preco="usd">
          {formatarUsd(c.precoUsd)}
        </p>
        <p className="text-xs text-texto-suave tabular-nums" data-preco="brl">
          {formatarBrl(c.precoBrl)}
        </p>
      </div>

      <div className="flex flex-col items-end gap-1">
        <Variacao rotulo={janelaEmDestaque} valor={valor(janelaEmDestaque)} estilo="etiqueta" />
        <Variacao rotulo={outra} valor={valor(outra)} />
      </div>
    </li>
  );
}
