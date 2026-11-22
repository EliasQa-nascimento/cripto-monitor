"use client";

import { useTransition } from "react";
import { atualizarAgora } from "@/app/acoes";

/** "Atualizar agora" (F5): busca as cotações na hora, sem recarregar a página inteira. */
export function BotaoAtualizar() {
  const [atualizando, iniciar] = useTransition();
  return (
    <button
      type="button"
      onClick={() => iniciar(() => atualizarAgora())}
      disabled={atualizando}
      aria-busy={atualizando}
      className="aba-3d ml-auto text-sm"
    >
      {atualizando ? "Atualizando…" : "↻ Atualizar agora"}
    </button>
  );
}
