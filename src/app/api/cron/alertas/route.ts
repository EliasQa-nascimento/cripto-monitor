import { connection, type NextRequest } from "next/server";
import { contarAlertasPendentes, verificarAlertas } from "@/lib/alertas-servidor";
import { buscarCotacoes } from "@/lib/cotacoes";
import { salvarCotacoesAtuais } from "@/lib/cotacoes-banco";
import { autorizadoCron } from "@/lib/cron";

/**
 * Verificação de alertas a cada 15 min, chamada por um agendador externo grátis
 * (cron-job.org; o cron grátis da Vercel só roda 1x por dia). Ver docs/MANUAL-TECNICO.md.
 * Só confere alertas (não grava o retrato do dia nem manda resumo: isso é do /api/cron das 9h).
 * Protegida pelo mesmo CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  await connection();
  if (!autorizadoCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  }

  try {
    // Sem alerta pendente, nem consulta a Binance.
    const pendentes = await contarAlertasPendentes();
    if (pendentes === 0) return Response.json({ ok: true, pendentes, alertas: 0 });

    const dados = await buscarCotacoes();
    // Aproveita a busca para renovar a reserva (usada quando a Binance cai).
    await salvarCotacoesAtuais(dados).catch((e) =>
      console.error("[cron/alertas] reserva:", e instanceof Error ? e.message : e),
    );
    const alertas = await verificarAlertas(dados.cotacoes);
    return Response.json({ ok: true, pendentes, alertas });
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    console.error("[cron/alertas] falhou:", erro);
    return Response.json({ ok: false, erro }, { status: 500 });
  }
}
