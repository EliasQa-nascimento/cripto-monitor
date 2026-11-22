"use server";

import { refresh } from "next/cache";
import { obterUsuario } from "@/lib/auth";

/** Botão "Atualizar agora" (F5): a tela é montada de novo e busca as cotações na hora. */
export async function atualizarAgora() {
  await obterUsuario();
  refresh();
}
