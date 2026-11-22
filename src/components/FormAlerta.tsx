"use client";

import { useActionState, useState } from "react";
import { criarAlerta, type EstadoAlerta } from "@/app/alertas/acoes";
import { formatarUsd } from "@/lib/formatar";
import { MOEDAS } from "@/lib/moedas";

type Props = { precosUsd: Record<string, number> };

const INICIAL: EstadoAlerta = { erro: null, sucesso: null, campos: { simbolo: "BTC", direcao: "acima", preco: "" } };

export function FormAlerta({ precosUsd }: Props) {
  const [estado, acao, enviando] = useActionState(criarAlerta, INICIAL);
  const c = estado.campos;
  const [moeda, setMoeda] = useState(c.simbolo);
  const atual = precosUsd[moeda];

  return (
    <form action={acao} className="card-3d flex flex-col gap-4 p-4 sm:p-6" aria-labelledby="titulo-form-alerta">
      <h2 id="titulo-form-alerta" className="text-lg font-bold">
        Novo alerta
      </h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="alerta-simbolo" className="text-sm font-semibold">
            Moeda
          </label>
          <select
            id="alerta-simbolo"
            name="simbolo"
            defaultValue={c.simbolo}
            onChange={(e) => setMoeda(e.target.value)}
            className="campo-3d"
          >
            {MOEDAS.map((m) => (
              <option key={m.simbolo} value={m.simbolo}>
                {m.simbolo} — {m.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="alerta-direcao" className="text-sm font-semibold">
            Avisar quando ficar
          </label>
          <select id="alerta-direcao" name="direcao" defaultValue={c.direcao} className="campo-3d">
            <option value="acima">acima de</option>
            <option value="abaixo">abaixo de</option>
          </select>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Preço (US$)</span>
          <input name="preco" inputMode="decimal" autoComplete="off" defaultValue={c.preco} className="campo-3d" />
        </label>
      </div>

      <p className="text-sm text-texto-suave" aria-live="polite">
        {atual ? `Preço agora de ${moeda}: ${formatarUsd(atual)}` : `Sem cotação de ${moeda} agora.`}
      </p>

      <p aria-live="polite" className="min-h-5 text-sm font-semibold">
        {estado.erro && <span id="erro-alerta" className="text-queda">{estado.erro}</span>}
        {estado.sucesso && !enviando && <span className="text-alta">✓ {estado.sucesso}</span>}
      </p>

      <button type="submit" className="botao-3d" disabled={enviando}>
        {enviando ? "Salvando…" : "Criar alerta"}
      </button>
    </form>
  );
}
