import { connection, type NextRequest } from "next/server";
import { enviarResumosDiarios, verificarAlertas } from "@/lib/alertas-servidor";
import { hojeEmSaoPaulo } from "@/lib/carteira";
import { buscarCotacoes } from "@/lib/cotacoes";
import { salvarCotacoesAtuais, salvarRetratoDiario } from "@/lib/cotacoes-banco";
import { autorizadoCron } from "@/lib/cron";
import { formatarData } from "@/lib/formatar";

/**
 * Tarefa das 9h (F5 + F6), chamada pela Vercel (vercel.json → crons, 12:00 UTC = 9h de Brasília).
 * Grava o retrato do dia e a reserva, confere os alertas e manda o resumo no Telegram.
 * Protegida pelo CRON_SECRET.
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

    // Telegram não pode derrubar o retrato: cada parte falha sozinha.
    const alertas = await verificarAlertas(dados.cotacoes).catch((e) => {
      console.error("[cron] alertas:", e instanceof Error ? e.message : e);
      return -1;
    });
    const resumos = await enviarResumosDiarios(dados.cotacoes, formatarData(data)).catch((e) => {
      console.error("[cron] resumos:", e instanceof Error ? e.message : e);
      return -1;
    });

    return Response.json({ ok: true, data, moedas, faltando: dados.faltando, alertas, resumos });
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    console.error("[cron] falhou:", erro);
    return Response.json({ ok: false, erro }, { status: 500 });
  }
}
