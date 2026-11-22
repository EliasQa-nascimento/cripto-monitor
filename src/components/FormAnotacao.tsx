"use client";

import { useActionState } from "react";
import { criarAnotacao, type EstadoForm } from "@/app/especialistas/acoes";
import { MOEDAS } from "@/lib/moedas";

const INICIAL: EstadoForm = { erro: null, sucesso: null, versao: 0 };

type Props = {
  especialistas: { id: string; nome: string }[];
  /** Moeda já escolhida pelo filtro (?moeda=SOL). */
  moedaInicial?: string;
};

export function FormAnotacao({ especialistas, moedaInicial }: Props) {
  const [estado, acao, enviando] = useActionState(criarAnotacao, INICIAL);
  // Com erro, os defaultValue trazem de volta o que foi digitado.
  const c = estado.campos ?? {};
  const texto = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");

  return (
    <form
      key={estado.versao}
      action={acao}
      className="card-3d flex flex-col gap-4 p-4 sm:p-6"
      aria-labelledby="titulo-form-anot"
    >
      <h2 id="titulo-form-anot" className="text-lg font-bold">
        Nova anotação
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label htmlFor="anot-simbolo" className="text-sm font-semibold">
            Moeda
          </label>
          <select id="anot-simbolo" name="simbolo" defaultValue={texto("simbolo") || moedaInicial || "BTC"} className="campo-3d">
            {MOEDAS.map((m) => (
              <option key={m.simbolo} value={m.simbolo}>
                {m.simbolo} — {m.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="anot-esp" className="text-sm font-semibold">
            Quem disse (opcional)
          </label>
          <select id="anot-esp" name="especialistaId" defaultValue={texto("especialistaId")} className="campo-3d">
            <option value="">— ninguém / eu mesmo —</option>
            {especialistas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Anotação</span>
        <textarea
          name="texto"
          rows={3}
          maxLength={2000}
          placeholder="Ex.: disse que SOL pode testar US$ 80 esta semana"
          defaultValue={texto("texto")}
          className="campo-3d"
        />
      </label>

      <label className="flex min-h-11 cursor-pointer items-center gap-2">
        <input type="checkbox" name="compartilhada" defaultChecked={c.compartilhada === true} className="h-5 w-5" />
        <span className="text-sm">Compartilhar com o outro usuário</span>
      </label>

      <p aria-live="polite" className="min-h-5 text-sm font-semibold">
        {estado.erro && <span id="erro-anotacao" className="text-queda">{estado.erro}</span>}
        {estado.sucesso && <span className="text-alta">✓ {estado.sucesso}</span>}
      </p>

      <button type="submit" className="botao-3d" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar anotação"}
      </button>
    </form>
  );
}
