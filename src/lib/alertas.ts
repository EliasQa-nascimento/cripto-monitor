/**
 * Alertas de preço e resumo diário (F6). Lógica pura, testada sem banco nem Telegram.
 */
import { createHmac } from "node:crypto";
import { lerNumero } from "./carteira";
import type { Cotacao } from "./cotacoes";
import { formatarPercentual, formatarUsd } from "./formatar";
import { buscarMoeda } from "./moedas";

export type Direcao = "acima" | "abaixo";

export type Alerta = {
  id: string;
  simbolo: string;
  direcao: Direcao;
  precoAlvoUsd: number;
  disparadoEm: string | null;
  criadoEm: string;
};

/** "Acima de X" dispara com preço ≥ X; "abaixo de X" com preço ≤ X. */
export function alertaDisparou(direcao: Direcao, alvo: number, preco: number): boolean {
  return direcao === "acima" ? preco >= alvo : preco <= alvo;
}

export function validarAlerta(
  campos: { simbolo: string; direcao: string; preco: string },
): { ok: true; alerta: { simbolo: string; direcao: Direcao; precoAlvoUsd: number } } | { ok: false; erro: string } {
  const moeda = buscarMoeda(campos.simbolo);
  if (!moeda) return { ok: false, erro: "Escolha uma moeda da lista." };
  if (campos.direcao !== "acima" && campos.direcao !== "abaixo") {
    return { ok: false, erro: "Escolha se é acima ou abaixo." };
  }
  const preco = lerNumero(campos.preco);
  if (preco === null || preco <= 0) return { ok: false, erro: "Digite o preço em dólar, maior que zero." };
  return { ok: true, alerta: { simbolo: moeda.simbolo, direcao: campos.direcao, precoAlvoUsd: preco } };
}

/** Escapa texto para o modo HTML do Telegram. */
export function escaparHtml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function mensagemAlerta(a: { simbolo: string; direcao: Direcao; precoAlvoUsd: number }, preco: number): string {
  const seta = a.direcao === "acima" ? "📈" : "📉";
  return [
    `${seta} <b>${escaparHtml(a.simbolo)}</b> ${a.direcao === "acima" ? "passou de" : "caiu abaixo de"} ${escaparHtml(formatarUsd(a.precoAlvoUsd))}`,
    `Preço agora: <b>${escaparHtml(formatarUsd(preco))}</b>`,
    "",
    "<i>Cripto Monitor · informativo, não é recomendação de investimento.</i>",
  ].join("\n");
}

/** Top 3 altas e top 3 quedas de 24h. Moedas sem dado ficam de fora. */
export function resumoDiario(cotacoes: readonly Cotacao[], dataBr: string): string {
  const com = cotacoes.filter((c) => c.variacao24h !== null) as (Cotacao & { variacao24h: number })[];
  const ordem = [...com].sort((a, b) => b.variacao24h - a.variacao24h || a.simbolo.localeCompare(b.simbolo));
  const altas = ordem.filter((c) => c.variacao24h > 0).slice(0, 3);
  const quedas = ordem.filter((c) => c.variacao24h < 0).reverse().slice(0, 3);
  const linha = (c: Cotacao & { variacao24h: number }) =>
    `• <b>${escaparHtml(c.simbolo)}</b> ${escaparHtml(formatarPercentual(c.variacao24h))} · ${escaparHtml(formatarUsd(c.precoUsd))}`;

  return [
    `☀️ <b>Resumo das 9h</b> · ${escaparHtml(dataBr)}`,
    "",
    "<b>Maiores altas (24h)</b>",
    ...(altas.length ? altas.map(linha) : ["• nenhuma moeda em alta"]),
    "",
    "<b>Maiores quedas (24h)</b>",
    ...(quedas.length ? quedas.map(linha) : ["• nenhuma moeda em queda"]),
    "",
    "<i>Informativo, não é recomendação de investimento.</i>",
  ].join("\n");
}

// ------------------------------------------------------------ conexão com o Telegram

/**
 * Código que liga o Telegram à conta: t.me/<bot>?start=<código>.
 * HMAC do id do usuário (não dá para adivinhar o de outra pessoa). Só [A-Za-z0-9_-], ≤ 64.
 */
export function codigoConexao(userId: string, segredo: string): string {
  return createHmac("sha256", segredo).update(`conectar:${userId}`).digest("base64url").slice(0, 24);
}

type Update = {
  update_id: number;
  message?: { text?: string; chat?: { id: number; type?: string } };
};

/** Acha, nas mensagens recebidas pelo bot, o "/start <código>" mais recente e devolve o chat. */
export function acharChatDoCodigo(updates: readonly Update[], codigo: string): number | null {
  for (let i = updates.length - 1; i >= 0; i--) {
    const m = updates[i].message;
    if (m?.text?.trim() === `/start ${codigo}` && m.chat?.type === "private" && typeof m.chat.id === "number") {
      return m.chat.id;
    }
  }
  return null;
}
