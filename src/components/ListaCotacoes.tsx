import { connection } from "next/server";
import { obterUsuario } from "@/lib/auth";
import { obterCotacoesDoServidor } from "@/lib/cotacoes-servidor";
import { formatarBrl, formatarHorario } from "@/lib/formatar";
import { buscarHistorico24h } from "@/lib/historico";
import { MOEDAS } from "@/lib/moedas";
import { BotaoAtualizar } from "./BotaoAtualizar";
import { RankingCotacoes } from "./RankingCotacoes";

const AVISOS = Object.fromEntries(MOEDAS.map((m) => [m.simbolo, m.aConfirmar]));

/** Parte da tela que depende da internet. Fica dentro de <Suspense> na página. */
export async function ListaCotacoes() {
  // Cotação muda a cada segundo: buscar sempre na hora do acesso.
  await connection();
  await obterUsuario(); // 2ª trava: sem login não mostra nada (F3).
  // Em paralelo: o histórico dos mini gráficos não atrasa as cotações.
  const [estado, historicos] = await Promise.all([obterCotacoesDoServidor(), buscarHistorico24h()]);

  if (estado.tipo === "erro") {
    return (
      <section role="alert" className="card-3d mt-6 p-4">
        <h2 className="text-lg font-semibold text-queda">Não foi possível carregar as cotações</h2>
        <p className="mt-1 text-texto-suave">
          A Binance ou a cotação do dólar não responderam. Tente de novo em instantes.
        </p>
        <div className="mt-3 flex">
          <BotaoAtualizar />
        </div>
      </section>
    );
  }

  const { dados } = estado;
  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-texto-suave">
        <span>
          Atualizado em{" "}
          <strong className="text-texto" data-testid="atualizado-em">
            {formatarHorario(dados.atualizadoEm)}
          </strong>
        </span>
        <span>
          Dólar: <strong className="text-texto tabular-nums">{formatarBrl(dados.cambio.usdBrl)}</strong>
          {dados.cambio.origem === "binance-usdtbrl" && " (aprox. pelo USDT)"}
          {dados.cambio.origem === "banco" && " (último salvo)"}
        </span>
        <BotaoAtualizar />
      </div>

      {estado.tipo === "desatualizado" && (
        <p role="alert" className="card-3d mt-3 px-4 py-3 text-sm font-semibold text-queda">
          ⚠️ Dados podem estar desatualizados: a última busca falhou. Mostrando os dados de{" "}
          {formatarHorario(dados.atualizadoEm)}.
        </p>
      )}

      {dados.faltando.length > 0 && (
        <p className="mt-3 text-sm text-texto-suave">
          Sem cotação na Binance: {dados.faltando.join(", ")}.
        </p>
      )}

      <RankingCotacoes cotacoes={dados.cotacoes} avisos={AVISOS} historicos={historicos} />
    </>
  );
}

/** Esqueleto mostrado enquanto as cotações carregam. */
export function ListaCotacoesCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando cotações">
      <div className="mt-6 h-10" />
      <ul className="card-3d mt-4 overflow-hidden pt-12">
        {MOEDAS.map((m) => (
          <li
            key={m.simbolo}
            className="flex h-16 items-center justify-between border-b border-[var(--borda)] px-4 opacity-70 last:border-b-0"
          >
            <span className="font-bold">{m.simbolo}</span>
            <span className="text-sm text-texto-suave">carregando…</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
