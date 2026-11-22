"use client";

import { useActionState } from "react";
import { cadastrarEspecialista, type EstadoForm } from "@/app/especialistas/acoes";
import { NOME_PLATAFORMA, PLATAFORMAS } from "@/lib/especialistas";
import { MOEDAS } from "@/lib/moedas";

const INICIAL: EstadoForm = { erro: null, sucesso: null, versao: 0 };

export function FormEspecialista() {
  const [estado, acao, enviando] = useActionState(cadastrarEspecialista, INICIAL);
  // Com erro, o React limpa o form após o envio: os defaultValue trazem o que foi digitado de volta.
  const c = estado.campos ?? {};
  const texto = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : "");
  const moedasMarcadas = Array.isArray(c.moedas) ? c.moedas : [];

  return (
    <form
      key={estado.versao}
      action={acao}
      className="card-3d flex flex-col gap-4 p-4 sm:p-6"
      aria-labelledby="titulo-form-esp"
    >
      <h2 id="titulo-form-esp" className="text-lg font-bold">
        Cadastrar especialista
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Nome</span>
          <input name="nome" maxLength={100} autoComplete="off" defaultValue={texto("nome")} className="campo-3d" />
        </label>
        <div className="flex flex-col gap-1">
          <label htmlFor="plataforma" className="text-sm font-semibold">
            Rede
          </label>
          <select id="plataforma" name="plataforma" defaultValue={texto("plataforma") || "auto"} className="campo-3d">
            <option value="auto">Detectar pelo link</option>
            {PLATAFORMAS.map((p) => (
              <option key={p} value={p}>
                {NOME_PLATAFORMA[p]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Link do perfil</span>
        <input
          name="url"
          type="text"
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="off"
          placeholder="https://instagram.com/fulano"
          defaultValue={texto("url")}
          className="campo-3d"
        />
      </label>

      <fieldset>
        <legend className="text-sm font-semibold">Moedas que ele comenta</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {MOEDAS.map((m) => (
            <label key={m.simbolo} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2">
              <input
                type="checkbox"
                name="moedas"
                value={m.simbolo}
                defaultChecked={moedasMarcadas.includes(m.simbolo)}
                className="h-5 w-5"
              />
              <span className="font-mono text-sm">{m.simbolo}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Observação (opcional)</span>
        <input name="observacao" maxLength={500} defaultValue={texto("observacao")} className="campo-3d" />
      </label>

      <p aria-live="polite" className="min-h-5 text-sm font-semibold">
        {estado.erro && <span id="erro-especialista" className="text-queda">{estado.erro}</span>}
        {estado.sucesso && <span className="text-alta">✓ {estado.sucesso}</span>}
      </p>

      <button type="submit" className="botao-3d" disabled={enviando}>
        {enviando ? "Salvando…" : "Cadastrar"}
      </button>
    </form>
  );
}
