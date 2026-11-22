import { connection } from "next/server";
import { obterCotacoes } from "@/lib/obter-cotacoes";
import { formatarBrl, formatarHorario } from "@/lib/formatar";
import { MOEDAS } from "@/lib/moedas";
import { CartaoMoeda } from "./CartaoMoeda";

/** Parte da tela que depende da internet. Fica dentro de <Suspense> na página. */
export async function ListaCotacoes() {
  // Cotação muda a cada segundo: buscar sempre na hora do acesso.
  await connection();
  const estado = await obterCotacoes();

  if (estado.tipo === "erro") {
    return (
      <section role="alert" className="card-3d mt-6 p-4">
        <h2 className="text-lg font-semibold text-queda">Não foi possível carregar as cotações</h2>
        <p className="mt-1 text-texto-suave">
          A Binance ou a cotação do dólar não responderam. Tente recarregar a página em instantes.
        </p>
      </section>
    );
  }

  const { dados } = estado;
  return (
    <>
      <div className="vidro mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl px-4 py-3 text-sm">
        <span>
          Atualizado em <strong>{formatarHorario(dados.atualizadoEm)}</strong>
        </span>
        <span>
          Dólar: <strong className="tabular-nums">{formatarBrl(dados.cambio.usdBrl)}</strong>
          {dados.cambio.origem === "binance-usdtbrl" && " (aprox. pelo USDT)"}
        </span>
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

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Cotações">
        {dados.cotacoes.map((c) => (
          <CartaoMoeda
            key={c.simbolo}
            cotacao={c}
            aConfirmar={MOEDAS.find((m) => m.simbolo === c.simbolo)?.aConfirmar}
          />
        ))}
      </ul>
    </>
  );
}

/** Esqueleto mostrado enquanto as cotações carregam. */
export function ListaCotacoesCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando cotações">
      <div className="vidro mt-6 h-11 rounded-xl" />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MOEDAS.map((m) => (
          <li key={m.simbolo} className="card-3d flex h-44 flex-col gap-2 p-4 opacity-70">
            <span className="font-mono text-lg font-bold">{m.simbolo}</span>
            <span className="text-sm text-texto-suave">carregando…</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
