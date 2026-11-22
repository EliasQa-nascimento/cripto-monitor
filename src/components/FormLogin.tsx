"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { entrar } from "@/app/login/acoes";
import { ESTADO_INICIAL } from "@/lib/login";

export function FormLogin() {
  const proximo = useSearchParams().get("proximo") ?? "";
  const [estado, acao, enviando] = useActionState(entrar, ESTADO_INICIAL);

  return (
    <form action={acao} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="proximo" value={proximo} />

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={estado.email}
          aria-invalid={estado.erro ? true : undefined}
          aria-describedby={estado.erro ? "erro-login" : undefined}
          className="campo-3d"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold">Senha</span>
        <input
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={estado.erro ? true : undefined}
          aria-describedby={estado.erro ? "erro-login" : undefined}
          className="campo-3d"
        />
      </label>

      {estado.erro && (
        <p id="erro-login" role="alert" className="text-sm font-semibold text-queda">
          {estado.erro}
        </p>
      )}

      <button type="submit" className="botao-3d mt-2" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
