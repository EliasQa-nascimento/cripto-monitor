"use server";

import { refresh } from "next/cache";
import { acharChatDoCodigo, codigoConexao, validarAlerta } from "@/lib/alertas";
import { obterUsuario } from "@/lib/auth";
import { ehUuid } from "@/lib/especialistas";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { enviarMensagem, lerMensagensRecebidas, telegramConfigurado } from "@/lib/telegram";

export type EstadoAlerta = {
  erro: string | null;
  sucesso: string | null;
  campos: { simbolo: string; direcao: string; preco: string };
};

export async function criarAlerta(anterior: EstadoAlerta, form: FormData): Promise<EstadoAlerta> {
  await obterUsuario();
  const campos = {
    simbolo: String(form.get("simbolo") ?? ""),
    direcao: String(form.get("direcao") ?? ""),
    preco: String(form.get("preco") ?? ""),
  };
  const v = validarAlerta(campos);
  if (!v.ok) return { erro: v.erro, sucesso: null, campos };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("alertas").insert({
    simbolo: v.alerta.simbolo,
    direcao: v.alerta.direcao,
    preco_alvo_usd: v.alerta.precoAlvoUsd,
  });
  if (error) {
    console.error("[alertas] falha ao criar:", error.code, error.message);
    return { erro: "Não foi possível salvar agora. Tente de novo em instantes.", sucesso: null, campos };
  }
  refresh();
  return {
    erro: null,
    sucesso: `Alerta de ${v.alerta.simbolo} criado.`,
    campos: { ...campos, preco: "" },
  };
}

export async function excluirAlerta(_a: { erro: string | null }, form: FormData) {
  await obterUsuario();
  const id = String(form.get("id") ?? "");
  if (!ehUuid(id)) return { erro: "Alerta inválido." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("alertas").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir agora." };
  refresh();
  return { erro: null };
}

/** Item 10: volta um alerta já disparado para "Esperando" (o RLS só deixa mexer nos próprios). */
export async function reativarAlerta(form: FormData) {
  await obterUsuario();
  const id = String(form.get("id") ?? "");
  if (!ehUuid(id)) return;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("alertas").update({ disparado_em: null }).eq("id", id);
  if (error) console.error("[alertas] falha ao reativar:", error.code, error.message);
  refresh();
}

export type EstadoTelegram = { erro: string | null; sucesso: string | null };

/** Procura o "/start <código>" que a pessoa mandou ao bot e guarda o chat dela no perfil. */
// Assinatura de useActionState (estado, form); nenhum dos dois é usado aqui.
export async function conectarTelegram(): Promise<EstadoTelegram> {
  const usuario = await obterUsuario();
  if (!telegramConfigurado()) return { erro: "O bot do Telegram ainda não foi configurado.", sucesso: null };

  const codigo = codigoConexao(usuario.id, process.env.TELEGRAM_BOT_TOKEN!);
  let chat: number | null;
  try {
    chat = acharChatDoCodigo(await lerMensagensRecebidas(), codigo);
  } catch (e) {
    console.error("[telegram] getUpdates:", e instanceof Error ? e.message : e);
    return { erro: "Não consegui falar com o Telegram agora. Tente de novo.", sucesso: null };
  }
  if (chat === null) {
    return {
      erro: "Ainda não achei sua mensagem. Abra o link, toque em \"Começar\" no bot e depois tente de novo.",
      sucesso: null,
    };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("perfis").update({ telegram_chat_id: chat }).eq("id", usuario.id);
  if (error) {
    const duplicado = error.code === "23505";
    return {
      erro: duplicado ? "Esse Telegram já está ligado à outra conta." : "Não foi possível salvar agora.",
      sucesso: null,
    };
  }
  await enviarMensagem(
    chat,
    `✅ Pronto, ${usuario.nome}! Seus alertas e o resumo das 9h vão chegar aqui.`,
  ).catch(() => undefined);
  refresh();
  return { erro: null, sucesso: "Telegram conectado! Mandei uma mensagem de confirmação." };
}

export async function desconectarTelegram() {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  await supabase.from("perfis").update({ telegram_chat_id: null }).eq("id", usuario.id);
  refresh();
}

export async function alternarResumo(form: FormData) {
  const usuario = await obterUsuario();
  const ligar = form.get("ligar") === "sim";
  const supabase = await criarClienteServidor();
  await supabase.from("perfis").update({ resumo_diario: ligar }).eq("id", usuario.id);
  refresh();
}
