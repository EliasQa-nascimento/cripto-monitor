import { connection, type NextRequest } from "next/server";
import { hojeEmSaoPaulo } from "@/lib/carteira";
import { buscarCotacoes } from "@/lib/cotacoes";
import { salvarCotacoesAtuais, salvarRetratoDiario } from "@/lib/cotacoes-banco";
import { autorizadoCron } from "@/lib/cron";

/**
 * Tarefa das 9h (F5), chamada pela Vercel (vercel.json → crons, 12:00 UTC = 9h de Brasília).
 * Busca as cotações e grava o retrato do dia + a reserva. Protegida pelo CRON_SECRET.
 */
export async function GET(request: NextRequest) {
  await connection();
  if (!autorizadoCron(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return Response.json({ erro: "não autorizado" }, { status: 401 });
  }

  try {
    const dados = await buscarCotacoes();
    const data = hojeEmSaoPaulo(new Date(dados.atualizadoEm));
    const [moedas] = await Promise.all([salvarRetratoDiario(dados, data), salvarCotacoesAtuais(dados)]);
    return Response.json({ ok: true, data, moedas, faltando: dados.faltando });
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    console.error("[cron] falhou:", erro);
    return Response.json({ ok: false, erro }, { status: 500 });
  }
}
