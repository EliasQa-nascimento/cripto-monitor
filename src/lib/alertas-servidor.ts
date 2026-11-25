import "server-only";
import { obterUsuario } from "./auth";
import { alertaDisparou, mensagemAlerta, resumoDiario, type Alerta, type Direcao } from "./alertas";
import type { Cotacao } from "./cotacoes";
import { criarClienteAdmin } from "./supabase/admin";
import { criarClienteServidor } from "./supabase/servidor";
import { enviarMensagem, telegramConfigurado } from "./telegram";

/** Alertas do usuário logado (o RLS garante que só vêm os dele). */
export async function listarAlertas(): Promise<Alerta[]> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("alertas")
    .select("id, simbolo, direcao, preco_alvo_usd, disparado_em, criado_em")
    .order("disparado_em", { ascending: false, nullsFirst: true })
    .order("criado_em", { ascending: false });
  if (error) throw new Error(`Falha ao ler alertas: ${error.message}`);
  return (data ?? []).map((l) => ({
    id: l.id,
    simbolo: l.simbolo,
    direcao: l.direcao as Direcao,
    precoAlvoUsd: Number(l.preco_alvo_usd),
    disparadoEm: l.disparado_em,
    criadoEm: l.criado_em,
  }));
}

/** chat_id por usuário (só quem conectou o Telegram). */
async function chatsPorUsuario(ids: string[]): Promise<Map<string, { chat: number; resumo: boolean }>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await criarClienteAdmin()
    .from("perfis")
    .select("id, telegram_chat_id, resumo_diario")
    .in("id", ids)
    .not("telegram_chat_id", "is", null);
  if (error) throw new Error(`Falha ao ler perfis: ${error.message}`);
  return new Map((data ?? []).map((p) => [p.id, { chat: Number(p.telegram_chat_id), resumo: p.resumo_diario }]));
}

/**
 * Confere todos os alertas pendentes contra os preços (F6). Cada alerta é marcado
 * como disparado ANTES de enviar (update condicional), então nunca avisa duas vezes,
 * mesmo com duas verificações ao mesmo tempo. Devolve quantos dispararam.
 */
export async function verificarAlertas(cotacoes: readonly Cotacao[]): Promise<number> {
  const precos = new Map(cotacoes.map((c) => [c.simbolo, c.precoUsd]));
  const admin = criarClienteAdmin();
  const { data, error } = await admin
    .from("alertas")
    .select("id, user_id, simbolo, direcao, preco_alvo_usd")
    .is("disparado_em", null);
  if (error) throw new Error(`Falha ao ler alertas pendentes: ${error.message}`);

  const disparados: { userId: string; texto: string }[] = [];
  for (const a of data ?? []) {
    const preco = precos.get(a.simbolo);
    const alvo = Number(a.preco_alvo_usd);
    if (preco === undefined || !alertaDisparou(a.direcao as Direcao, alvo, preco)) continue;

    const { data: marcado } = await admin
      .from("alertas")
      .update({ disparado_em: new Date().toISOString() })
      .eq("id", a.id)
      .is("disparado_em", null)
      .select("id");
    if (!marcado?.length) continue; // outra verificação já pegou
    disparados.push({
      userId: a.user_id,
      texto: mensagemAlerta({ simbolo: a.simbolo, direcao: a.direcao as Direcao, precoAlvoUsd: alvo }, preco),
    });
  }

  if (disparados.length && telegramConfigurado()) {
    const chats = await chatsPorUsuario([...new Set(disparados.map((d) => d.userId))]);
    for (const d of disparados) {
      const c = chats.get(d.userId);
      if (!c) continue; // sem Telegram: o alerta aparece como disparado na tela
      await enviarMensagem(c.chat, d.texto).catch((e) =>
        console.error("[alertas] não enviou:", e instanceof Error ? e.message : e),
      );
    }
  }
  return disparados.length;
}

/** Quantos alertas ainda não dispararam (de todos os usuários). Barato: só conta. */
export async function contarAlertasPendentes(): Promise<number> {
  const { count, error } = await criarClienteAdmin()
    .from("alertas")
    .select("id", { count: "exact", head: true })
    .is("disparado_em", null);
  if (error) throw new Error(`Falha ao contar alertas: ${error.message}`);
  return count ?? 0;
}

/** Resumo das 9h para quem conectou o Telegram e deixou o resumo ligado. */
export async function enviarResumosDiarios(cotacoes: readonly Cotacao[], dataBr: string): Promise<number> {
  if (!telegramConfigurado()) return 0;
  const { data, error } = await criarClienteAdmin()
    .from("perfis")
    .select("telegram_chat_id")
    .eq("resumo_diario", true)
    .not("telegram_chat_id", "is", null);
  if (error) throw new Error(`Falha ao ler perfis: ${error.message}`);
  const texto = resumoDiario(cotacoes, dataBr);
  let enviados = 0;
  for (const p of data ?? []) {
    try {
      await enviarMensagem(Number(p.telegram_chat_id), texto);
      enviados++;
    } catch (e) {
      console.error("[resumo] não enviou:", e instanceof Error ? e.message : e);
    }
  }
  return enviados;
}
