"use client";

import { useActionState } from "react";

export type EstadoExclusao = { erro: string | null };
type AcaoExcluir = (anterior: EstadoExclusao, form: FormData) => Promise<EstadoExclusao>;

type Props = {
  acao: AcaoExcluir;
  id: string;
  /** Texto da confirmação e do rótulo acessível: "Excluir <descricao>?" */
  descricao: string;
  /** Campos extras enviados junto (ex.: simbolo). */
  extras?: Record<string, string>;
};

/** Excluir com confirmação. A Server Action confere o dono de novo (RLS). */
export function BotaoExcluir({ acao, id, descricao, extras = {} }: Props) {
  const [estado, executar, enviando] = useActionState(acao, { erro: null });

  return (
    <form
      action={executar}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir ${descricao}?`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="id" value={id} />
      {Object.entries(extras).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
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
