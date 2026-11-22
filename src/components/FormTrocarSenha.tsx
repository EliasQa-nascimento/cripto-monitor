"use client";

import { useActionState, useEffect, useRef } from "react";
import { trocarSenha } from "@/app/conta/acoes";
import { ESTADO_SENHA_INICIAL, MSG_SENHA_OK, SENHA_MINIMO } from "@/lib/senha";

const CAMPOS = [
  { nome: "atual", rotulo: "Senha atual", auto: "current-password" },
  { nome: "nova", rotulo: "Nova senha", auto: "new-password" },
  { nome: "confirmacao", rotulo: "Repita a nova senha", auto: "new-password" },
] as const;

export function FormTrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, ESTADO_SENHA_INICIAL);
  const form = useRef<HTMLFormElement>(null);

  // Deu certo: limpa os campos para a senha não ficar na tela.
  useEffect(() => {
    if (estado.ok) form.current?.reset();
  }, [estado]);

  return (
    <form ref={form} action={acao} className="flex flex-col gap-4" noValidate>
      {CAMPOS.map((c) => (
        <div key={c.nome} className="flex flex-col gap-1">
          <label htmlFor={`campo-${c.nome}`} className="text-sm font-semibold">
            {c.rotulo}
          </label>
          <input
            id={`campo-${c.nome}`}
            name={c.nome}
            type="password"
            autoComplete={c.auto}
            required
            minLength={c.nome === "atual" ? undefined : SENHA_MINIMO}
            aria-invalid={estado.erro ? true : undefined}
            aria-describedby={estado.erro ? "erro-senha" : c.nome === "nova" ? "dica-senha" : undefined}
            className="campo-3d"
          />
          {c.nome === "nova" && (
            <span id="dica-senha" className="text-xs text-texto-suave">
              Pelo menos {SENHA_MINIMO} caracteres, com letras e números.
            </span>
          )}
        </div>
      ))}

      {estado.erro && (
        <p id="erro-senha" role="alert" className="text-sm font-semibold text-queda">
          {estado.erro}
        </p>
      )}
      {estado.ok && (
        <p role="status" className="text-sm font-semibold text-alta">
          ✅ {MSG_SENHA_OK}
        </p>
      )}

      <button type="submit" className="botao-3d mt-2" disabled={enviando}>
        {enviando ? "Trocando…" : "Trocar senha"}
      </button>
    </form>
  );
}
