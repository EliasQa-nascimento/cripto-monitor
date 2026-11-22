import { timingSafeEqual } from "node:crypto";

/**
 * A Vercel chama o cron com "Authorization: Bearer <CRON_SECRET>".
 * Comparação em tempo constante (não vaza a senha pelo tempo de resposta).
 * Sem segredo configurado, recusa sempre.
 */
export function autorizadoCron(cabecalho: string | null, segredo: string | undefined): boolean {
  if (!segredo || segredo.length < 16 || !cabecalho) return false;
  const esperado = Buffer.from(`Bearer ${segredo}`);
  const recebido = Buffer.from(cabecalho);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}
