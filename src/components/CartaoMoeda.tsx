import Link from "next/link";
import type { Cotacao } from "@/lib/cotacoes";
import { formatarBrl, formatarCompacto, formatarUsd } from "@/lib/formatar";
import type { Janela } from "@/lib/binance";
import { Variacao } from "./Variacao";

type Props = {
  cotacao: Cotacao;
  posicao?: number;
  janelaEmDestaque?: Janela;
  aConfirmar?: string;
};

export function CartaoMoeda({ cotacao: c, posicao, janelaEmDestaque, aConfirmar }: Props) {
  return (
    <li
      className="card-3d flex flex-col gap-3 p-4"
      data-testid="cartao-moeda"
      data-simbolo={c.simbolo}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          {posicao !== undefined && (
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-texto-suave"
              style={{ boxShadow: "var(--sombra-1), var(--brilho-topo)" }}
              aria-label={`Posição ${posicao}`}
            >
              {posicao}
            </span>
          )}
          <div>
            <h3 className="font-mono text-lg font-bold leading-tight">{c.simbolo}</h3>
            <p className="text-sm text-texto-suave">{c.nome}</p>
          </div>
        </div>
        {c.volume24hUsd !== null && (
          <p className="text-right text-xs text-texto-suave">
            Vol. 24h
            <br />
            <span className="tabular-nums">US$ {formatarCompacto(c.volume24hUsd)}</span>
          </p>
        )}
      </div>

      <div>
        <p className="text-2xl font-bold tabular-nums" data-preco="usd">
          {formatarUsd(c.precoUsd)}
        </p>
        <p className="text-base text-texto-suave tabular-nums" data-preco="brl">
          {formatarBrl(c.precoBrl)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Variacao rotulo="4h" valor={c.variacao4h} destaque={janelaEmDestaque === "4h"} />
        <Variacao rotulo="24h" valor={c.variacao24h} destaque={janelaEmDestaque === "24h"} />
      </div>

      {aConfirmar && <p className="text-xs text-texto-suave">⚠️ A confirmar: {aConfirmar}</p>}

      <Link
        href={`/especialistas?moeda=${c.simbolo}`}
        className="mt-auto self-start text-sm font-semibold text-primaria underline underline-offset-2"
        aria-label={`Anotações e especialistas sobre ${c.simbolo}`}
      >
        📝 Anotações
      </Link>
    </li>
  );
}
