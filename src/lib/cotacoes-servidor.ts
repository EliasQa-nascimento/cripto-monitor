import "server-only";
import { after } from "next/server";
import { verificarAlertas } from "./alertas-servidor";
import { carregarCotacoesSalvas, salvarCotacoesAtuais } from "./cotacoes-banco";
import { obterCotacoes, type EstadoCotacoes } from "./obter-cotacoes";

/** Intervalo mínimo entre gravações da reserva (evita gravar a cada F5). */
const INTERVALO_GRAVACAO_MS = 60_000;
let ultimaGravacao = 0;

/**
 * Cotações para as páginas: busca na Binance e, se der certo, grava a reserva no
 * banco DEPOIS de responder (after), sem atrasar a tela. Se falhar, usa a reserva.
 */
export function obterCotacoesDoServidor(): Promise<EstadoCotacoes> {
  return obterCotacoes(fetch, {
    salvar: (dados) => {
      const agora = Date.now();
      if (agora - ultimaGravacao < INTERVALO_GRAVACAO_MS) return;
      ultimaGravacao = agora;
      after(async () => {
        try {
          await salvarCotacoesAtuais(dados);
        } catch (e) {
          ultimaGravacao = 0; // tenta de novo na próxima
          console.error("[cotacoes] não salvou a reserva:", e instanceof Error ? e.message : e);
        }
        // Aproveita a busca para conferir os alertas (F6), sem esperar o cron das 9h.
        try {
          await verificarAlertas(dados.cotacoes);
        } catch (e) {
          console.error("[alertas] verificação falhou:", e instanceof Error ? e.message : e);
        }
      });
    },
    carregar: carregarCotacoesSalvas,
  });
}
