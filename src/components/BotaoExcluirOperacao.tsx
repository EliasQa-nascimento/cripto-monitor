"use client";

import { useActionState } from "react";
import { excluirOperacao } from "@/app/carteira/acoes";

type Props = { id: string; simbolo: string; descricao: string };

/** Excluir com confirmação (F4: "clico em excluir e confirmo"). */
export function BotaoExcluirOperacao({ id, simbolo, descricao }: Props) {
  const [estado, acao, enviando] = useActionState(excluirOperacao, { erro: null });

  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir ${descricao}?`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="simbolo" value={simbolo} />
      <button
        type="submit"
        disabled={enviando}
        className="min-h-11 rounded-lg px-3 text-sm font-semibold text-queda underline underline-offset-2"
        aria-label={`Excluir ${descricao}`}
      >
        {enviando ? "Excluindo…" : "Excluir"}
      </button>
      {estado.erro && (
        <p role="alert" className="max-w-xs text-right text-xs font-semibold text-queda">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
