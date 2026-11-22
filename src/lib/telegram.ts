/**
 * Bot API do Telegram (sem biblioteca). O token fica só no servidor.
 * `buscador` injetável para os testes não chamarem o Telegram de verdade.
 */
type Buscador = typeof fetch;

export class TelegramErro extends Error {}

function token(): string {
  const t = process.env.TELEGRAM_BOT_TOKEN;
  if (!t) throw new TelegramErro("Falta TELEGRAM_BOT_TOKEN (veja docs/MANUAL-TECNICO.md, seção 5).");
  return t;
}

export function telegramConfigurado(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

async function chamar<T>(metodo: string, corpo: Record<string, unknown>, buscador: Buscador): Promise<T> {
  const resp = await buscador(`https://api.telegram.org/bot${token()}/${metodo}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const json = (await resp.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
  // Nunca incluir a URL (tem o token) na mensagem de erro.
  if (!json?.ok) throw new TelegramErro(`Telegram ${metodo}: ${json?.description ?? resp.status}`);
  return json.result as T;
}

export function enviarMensagem(chatId: number, html: string, buscador: Buscador = fetch) {
  return chamar("sendMessage", { chat_id: chatId, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true } }, buscador);
}

export function lerMensagensRecebidas(buscador: Buscador = fetch) {
  return chamar<{ update_id: number; message?: { text?: string; chat?: { id: number; type?: string } } }[]>(
    "getUpdates",
    { allowed_updates: ["message"], limit: 100 },
    buscador,
  );
}

let nomeDoBot: string | null = null;
/** @usuario do bot (para montar o link t.me/...). Guardado em memória. */
export async function usuarioDoBot(buscador: Buscador = fetch): Promise<string> {
  if (!nomeDoBot) nomeDoBot = (await chamar<{ username: string }>("getMe", {}, buscador)).username;
  return nomeDoBot;
}
