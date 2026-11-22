"use client";

import { useActionState } from "react";
import { conectarTelegram, type EstadoTelegram } from "@/app/alertas/acoes";

type Props = { link: string };

/** Passo a passo: abrir o bot com o código e confirmar aqui. */
export function ConectarTelegram({ link }: Props) {
  const [estado, acao, enviando] = useActionState<EstadoTelegram, FormData>(conectarTelegram, {
    erro: null,
    sucesso: null,
  });

  return (
    <div className="flex flex-col gap-3">
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>
          Toque em <strong>Abrir o bot</strong> e, no Telegram, toque em <strong>Começar</strong> (ou{" "}
          <strong>Iniciar</strong>).
        </li>
        <li>
          Volte aqui e toque em <strong>Já mandei</strong>.
        </li>
      </ol>
      <div className="flex flex-wrap gap-3">
        <a href={link} target="_blank" rel="noopener noreferrer" className="botao-3d text-sm">
          Abrir o bot ↗
        </a>
        <form action={acao}>
          <button type="submit" className="aba-3d" disabled={enviando}>
            {enviando ? "Procurando…" : "Já mandei"}
          </button>
        </form>
      </div>
      <p aria-live="polite" className="min-h-5 text-sm font-semibold">
        {estado.erro && <span className="text-queda">{estado.erro}</span>}
        {estado.sucesso && <span className="text-alta">✓ {estado.sucesso}</span>}
      </p>
    </div>
  );
}
