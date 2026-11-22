"use client";

import { useActionState, useRef } from "react";
import { registrarOperacao, type EstadoOperacao } from "@/app/carteira/acoes";
import { MOEDAS } from "@/lib/moedas";

type Props = {
  hoje: string;
  /** Preço atual em US$ por símbolo, para o botão "usar preço atual". */
  precosUsd: Record<string, number>;
};

export function FormOperacao({ hoje, precosUsd }: Props) {
  const inicial: EstadoOperacao = {
    erro: null,
    sucesso: null,
    campos: { simbolo: "BTC", tipo: "compra", quantidade: "", precoUsd: "", data: hoje, observacao: "" },
  };
  const [estado, acao, enviando] = useActionState(registrarOperacao, inicial);
  const moedaRef = useRef<HTMLSelectElement>(null);
  const precoRef = useRef<HTMLInputElement>(null);
  const c = estado.campos;

  function usarPrecoAtual() {
    const preco = precosUsd[moedaRef.current?.value ?? ""];
    if (preco && precoRef.current) {
      precoRef.current.value = String(Number(preco.toPrecision(8)));
      precoRef.current.focus();
    }
  }

  return (
    <form action={acao} className="card-3d flex flex-col gap-4 p-4 sm:p-6" aria-labelledby="titulo-form">
      <h2 id="titulo-form" className="text-lg font-bold">
        Registrar operação
      </h2>

      <fieldset className="flex gap-3">
        <legend className="sr-only">Tipo</legend>
        {(["compra", "venda"] as const).map((t) => (
          <label key={t} className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
            <input type="radio" name="tipo" value={t} defaultChecked={c.tipo === t} className="h-5 w-5" />
            {t === "compra" ? "Compra" : "Venda"}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          {/* Label separado: envolvendo o <select>, o nome acessível incluiria todas as opções. */}
          <label htmlFor="simbolo" className="text-sm font-semibold">
            Moeda
          </label>
          <select id="simbolo" name="simbolo" ref={moedaRef} defaultValue={c.simbolo} className="campo-3d">
            {MOEDAS.map((m) => (
              <option key={m.simbolo} value={m.simbolo}>
                {m.simbolo} — {m.nome}
              </option>
            ))}
          </select>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Data</span>
          <input type="date" name="data" defaultValue={c.data} max={hoje} className="campo-3d" />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Quantidade</span>
          <input
            name="quantidade"
            inputMode="decimal"
            autoComplete="off"
            placeholder="ex.: 0,5"
            defaultValue={c.quantidade}
            className="campo-3d"
          />
        </label>

        <div className="flex flex-col gap-1">
          <label htmlFor="precoUsd" className="text-sm font-semibold">
            Preço por moeda (US$)
          </label>
          <input
            id="precoUsd"
            name="precoUsd"
            ref={precoRef}
            inputMode="decimal"
            autoComplete="off"
            placeholder="ex.: 65000"
            defaultValue={c.precoUsd}
            className="campo-3d"
          />
          <button
            type="button"
            onClick={usarPrecoAtual}
            className="self-start text-sm font-semibold text-primaria underline underline-offset-2"
          >
            Usar preço atual
          </button>
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Observação (opcional)</span>
        <input name="observacao" maxLength={500} defaultValue={c.observacao} className="campo-3d" />
      </label>

      <p aria-live="polite" className="min-h-5 text-sm font-semibold">
        {estado.erro && (
          <span id="erro-operacao" className="text-queda">
            {estado.erro}
          </span>
        )}
        {estado.sucesso && !enviando && (
          <span id="sucesso-operacao" className="text-alta">
            ✓ {estado.sucesso}
          </span>
        )}
      </p>

      <button type="submit" className="botao-3d" disabled={enviando}>
        {enviando ? "Salvando…" : "Salvar operação"}
      </button>
    </form>
  );
}
