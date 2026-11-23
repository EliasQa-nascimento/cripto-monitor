import { connection } from "next/server";
import { hojeEmSaoPaulo, calcularPosicoes, resumirCarteira, type Posicao } from "@/lib/carteira";
import { listarOperacoes } from "@/lib/carteira-dados";
import {
  formatarBrl,
  formatarData,
  formatarPercentual,
  formatarQuantidade,
  formatarUsd,
} from "@/lib/formatar";
import { obterCotacoesDoServidor } from "@/lib/cotacoes-servidor";
import { excluirOperacao } from "@/app/carteira/acoes";
import { buscarHistorico24h, serieDaCarteira } from "@/lib/historico";
import { BotaoExcluir } from "./BotaoExcluir";
import { MiniGrafico } from "./MiniGrafico";
import { FormOperacao } from "./FormOperacao";

/** Texto e cor de lucro/prejuízo: verde ▲ / vermelho ▼. */
function Lucro({ usd, pct, testId }: { usd: number | null; pct: number | null; testId?: string }) {
  if (usd === null) return <span className="text-texto-suave">sem cotação</span>;
  const cor = usd > 0 ? "text-alta" : usd < 0 ? "text-queda" : "text-texto-suave";
  const seta = usd > 0 ? "▲" : usd < 0 ? "▼" : "•";
  return (
    <span className={`font-semibold tabular-nums ${cor}`} data-testid={testId}>
      <span aria-hidden="true">{seta} </span>
      {usd > 0 ? "+" : ""}
      {formatarUsd(usd)}
      {pct !== null && ` (${formatarPercentual(pct)})`}
    </span>
  );
}

function CartaoPosicao({ p }: { p: Posicao }) {
  return (
    <li className="card-3d flex flex-col gap-2 p-4" data-testid="posicao" data-simbolo={p.simbolo}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-mono text-lg font-bold">{p.simbolo}</h3>
        <span className="tabular-nums text-sm" data-testid="posicao-quantidade">
          {formatarQuantidade(p.quantidade)}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        <dt className="text-texto-suave">Preço médio</dt>
        <dd className="text-right tabular-nums">{formatarUsd(p.precoMedioUsd)}</dd>
        <dt className="text-texto-suave">Preço atual</dt>
        <dd className="text-right tabular-nums">
          {p.precoAtualUsd === null ? "—" : formatarUsd(p.precoAtualUsd)}
        </dd>
        <dt className="text-texto-suave">Investido</dt>
        <dd className="text-right tabular-nums">{formatarUsd(p.custoUsd)}</dd>
        <dt className="text-texto-suave">Valor atual</dt>
        <dd className="text-right tabular-nums">
          {p.valorAtualUsd === null ? "—" : formatarUsd(p.valorAtualUsd)}
          {p.valorAtualBrl !== null && (
            <span className="block text-xs text-texto-suave">{formatarBrl(p.valorAtualBrl)}</span>
          )}
        </dd>
      </dl>
      <p className="text-sm">
        <Lucro usd={p.lucroUsd} pct={p.lucroPct} />
      </p>
      {Math.abs(p.lucroRealizadoUsd) > 0.005 && (
        <p className="text-xs text-texto-suave">
          Já realizado nas vendas: {p.lucroRealizadoUsd > 0 ? "+" : ""}
          {formatarUsd(p.lucroRealizadoUsd)}
        </p>
      )}
    </li>
  );
}

/** Conteúdo da carteira: lê sessão, banco e cotações, então fica dentro de <Suspense>. */
export async function Carteira() {
  await connection();
  const [operacoes, cotacoes, historicos] = await Promise.all([
    listarOperacoes(),
    obterCotacoesDoServidor(),
    buscarHistorico24h(),
  ]);

  const dados = cotacoes.tipo === "erro" ? null : cotacoes.dados;
  const precos = new Map(dados?.cotacoes.map((c) => [c.simbolo, c.precoUsd]) ?? []);
  const posicoes = calcularPosicoes(operacoes, precos, dados?.cambio.usdBrl ?? null);
  const abertas = posicoes.filter((p) => p.quantidade > 0);
  const resumo = resumirCarteira(posicoes);
  const serie = serieDaCarteira(posicoes, historicos);

  return (
    <div className="mt-6 flex flex-col gap-8">
      {cotacoes.tipo !== "ok" && (
        <p role="alert" className="card-3d px-4 py-3 text-sm font-semibold text-queda">
          ⚠️ Cotações indisponíveis ou desatualizadas: o valor atual e o lucro podem não aparecer.
        </p>
      )}

      <section aria-labelledby="titulo-resumo" className="card-3d p-4 sm:p-6">
        <h2 id="titulo-resumo" className="text-sm text-texto-suave">
          Resumo da carteira · valor atual (US$)
        </h2>
        <dl className="mt-1 flex flex-col gap-1">
          <dt className="sr-only">Valor atual</dt>
          <dd className="flex flex-wrap items-end justify-between gap-3">
            <span className="text-4xl font-bold tabular-nums sm:text-5xl">
              {resumo.valorAtualUsd === null ? "—" : formatarUsd(resumo.valorAtualUsd)}
            </span>
            {serie && (
              <span className="flex flex-col items-end text-xs text-texto-suave">
                <MiniGrafico valores={serie} largura={140} altura={44} />
                últimas 24h (com as quantidades de hoje)
              </span>
            )}
          </dd>
          {resumo.valorAtualBrl !== null && (
            <dd className="text-sm text-texto-suave tabular-nums">≈ {formatarBrl(resumo.valorAtualBrl)}</dd>
          )}
          <dt className="mt-2 text-xs text-texto-suave">Lucro / prejuízo</dt>
          <dd className="text-sm">
            <Lucro usd={resumo.lucroUsd} pct={resumo.lucroPct} testId="resumo-lucro" />
          </dd>
          <dt className="mt-2 text-xs text-texto-suave">Investido</dt>
          <dd className="text-sm font-semibold tabular-nums" data-testid="resumo-investido">
            {formatarUsd(resumo.custoUsd)}
          </dd>
        </dl>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <FormOperacao hoje={hojeEmSaoPaulo()} precosUsd={Object.fromEntries(precos)} />

        <section aria-labelledby="titulo-posicoes">
          <h2 id="titulo-posicoes" className="text-lg font-bold">
            Por moeda
          </h2>
          {abertas.length === 0 ? (
            <p className="mt-3 text-texto-suave">
              Nenhuma moeda na carteira ainda. Registre a primeira compra ao lado.
            </p>
          ) : (
            <ul className="mt-3 grid gap-4 sm:grid-cols-2">
              {abertas.map((p) => (
                <CartaoPosicao key={p.simbolo} p={p} />
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="titulo-operacoes">
        <h2 id="titulo-operacoes" className="text-lg font-bold">
          Operações ({operacoes.length})
        </h2>
        {operacoes.length === 0 ? (
          <p className="mt-3 text-texto-suave">Nenhuma operação registrada.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {operacoes.map((o) => {
              const descricao = `${o.tipo} de ${formatarQuantidade(o.quantidade)} ${o.simbolo} em ${formatarData(o.data)}`;
              return (
                <li
                  key={o.id}
                  className="card-3d flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  data-testid="operacao"
                  data-observacao={o.observacao ?? ""}
                >
                  <div className="flex flex-col gap-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-bold uppercase ${
                          o.tipo === "compra" ? "text-alta" : "text-queda"
                        }`}
                        style={{
                          background: `color-mix(in srgb, var(${o.tipo === "compra" ? "--cor-alta" : "--cor-queda"}) 14%, transparent)`,
                        }}
                      >
                        {o.tipo}
                      </span>
                      <strong className="font-mono">{o.simbolo}</strong>
                      <span className="tabular-nums">
                        {formatarQuantidade(o.quantidade)} × {formatarUsd(o.precoUsd)}
                      </span>
                      <span className="text-sm text-texto-suave tabular-nums">
                        = {formatarUsd(o.quantidade * o.precoUsd)}
                      </span>
                    </p>
                    <p className="text-xs text-texto-suave">
                      {formatarData(o.data)}
                      {o.observacao && ` · ${o.observacao}`}
                    </p>
                  </div>
                  <BotaoExcluir
                    acao={excluirOperacao}
                    id={o.id}
                    descricao={descricao}
                    extras={{ simbolo: o.simbolo }}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export function CarteiraCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando carteira" className="mt-6 flex flex-col gap-8">
      <div className="card-3d h-40" />
      <div className="card-3d h-80 opacity-70" />
    </div>
  );
}
