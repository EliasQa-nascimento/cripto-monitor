"use server";

import { connection } from "next/server";
import { obterUsuario } from "@/lib/auth";
import {
  MSG_SENHA_ATUAL_ERRADA,
  MSG_SENHA_FALHA,
  mensagemErroNovaSenha,
  validarTrocaDeSenha,
  type EstadoSenha,
} from "@/lib/senha";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Troca a senha do próprio usuário. Confere a senha atual antes (quem pegar o
 * celular desbloqueado não consegue trocar a senha) e só então grava a nova.
 */
export async function trocarSenha(_anterior: EstadoSenha, form: FormData): Promise<EstadoSenha> {
  await connection();
  await obterUsuario(); // 2ª trava: sem login vai para /login.

  const atual = String(form.get("atual") ?? "");
  const nova = String(form.get("nova") ?? "");
  const confirmacao = String(form.get("confirmacao") ?? "");

  const regras = validarTrocaDeSenha(atual, nova, confirmacao);
  if (!regras.ok) return { erro: regras.erro, ok: false };

  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";
  if (!email) return { erro: MSG_SENHA_FALHA, ok: false };

  // Entrar de novo com a senha atual prova que é a própria pessoa
  // (e deixa a sessão "recente", exigida pelo Supabase para trocar a senha).
  const conferir = await supabase.auth.signInWithPassword({ email, password: atual });
  if (conferir.error) {
    const muitas = conferir.error.status === 429;
    return {
      erro: muitas ? "Muitas tentativas. Espere alguns minutos e tente de novo." : MSG_SENHA_ATUAL_ERRADA,
      ok: false,
    };
  }

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) return { erro: mensagemErroNovaSenha(error), ok: false };

  return { erro: null, ok: true };
}
