import Link from "next/link";
import { connection } from "next/server";
import { excluirAnotacao, excluirEspecialista } from "@/app/especialistas/acoes";
import { carregarCotacoesSalvas } from "@/lib/cotacoes-banco";
import { NOME_PLATAFORMA, variacaoDesdeAnotacao } from "@/lib/especialistas";
import { listarAnotacoes, listarEspecialistas } from "@/lib/especialistas-dados";
import { formatarHorario, formatarPercentual, formatarUsd } from "@/lib/formatar";
import { buscarMoeda, MOEDAS } from "@/lib/moedas";
import { BotaoExcluir } from "./BotaoExcluir";
import { FormAnotacao } from "./FormAnotacao";
import { FormEspecialista } from "./FormEspecialista";

type Props = { busca: Promise<{ moeda?: string | string[] }> };

/** Conteúdo da página: lê sessão e banco, então fica dentro de <Suspense>. */
export async function Especialistas({ busca }: Props) {
  await connection();
  const { moeda: bruto } = await busca;
  const filtro = buscarMoeda(typeof bruto === "string" ? bruto : "")?.simbolo;

  const [especialistas, anotacoes, salvas] = await Promise.all([
    listarEspecialistas(),
    listarAnotacoes(filtro),
    // Último preço guardado (renovado ao abrir o app e pelo cron): barato e suficiente para o "desde a anotação".
    carregarCotacoesSalvas().catch(() => null),
  ]);
  const precoAgora = new Map(salvas?.cotacoes.map((c) => [c.simbolo, c.precoUsd]) ?? []);
  const visiveis = filtro ? especialistas.filter((e) => e.moedas.includes(filtro)) : especialistas;

  return (
    <div className="mt-6 flex flex-col gap-8">
      <nav aria-label="Filtrar por moeda" className="flex flex-wrap gap-2">
        <Link href="/especialistas" aria-current={filtro ? undefined : "page"} className="aba-3d text-sm">
          Todas
        </Link>
        {MOEDAS.map((m) => (
          <Link
            key={m.simbolo}
            href={`/especialistas?moeda=${m.simbolo}`}
            aria-current={filtro === m.simbolo ? "page" : undefined}
            className="aba-3d font-mono text-sm"
          >
            {m.simbolo}
          </Link>
        ))}
      </nav>

      <section aria-labelledby="titulo-anotacoes">
        <h2 id="titulo-anotacoes" className="text-lg font-bold">
          Anotações{filtro ? ` sobre ${filtro}` : ""} ({anotacoes.length})
        </h2>
        {anotacoes.length === 0 ? (
          <p className="mt-3 text-texto-suave">Nenhuma anotação{filtro ? ` sobre ${filtro}` : ""} ainda.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {anotacoes.map((a) => (
              <li
                key={a.id}
                className="card-3d flex flex-wrap items-start justify-between gap-3 px-4 py-3"
                data-testid="anotacao"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <strong className="font-mono">{a.simbolo}</strong>
                    {a.especialistaNome && <span>· {a.especialistaNome}</span>}
                    <span className="text-texto-suave">· {formatarHorario(a.criadoEm)}</span>
                    {a.precoUsdNaHora !== null && (
                      <span className="text-texto-suave tabular-nums">· preço na hora {formatarUsd(a.precoUsdNaHora)}</span>
                    )}
                    <DesdeAnotacao variacao={variacaoDesdeAnotacao(a.precoUsdNaHora, precoAgora.get(a.simbolo))} />
                    <span className="text-xs text-texto-suave">
                      {a.ehMinha ? (a.compartilhada ? "🔓 compartilhada" : "🔒 só você") : `👥 de ${a.autorNome ?? "outra pessoa"}`}
                    </span>
                  </p>
                  <p className="whitespace-pre-wrap break-words">{a.texto}</p>
                </div>
                {a.ehMinha && (
                  <BotaoExcluir acao={excluirAnotacao} id={a.id} descricao={`anotação sobre ${a.simbolo}`} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <FormAnotacao especialistas={especialistas.map((e) => ({ id: e.id, nome: e.nome }))} moedaInicial={filtro} />
        <FormEspecialista />
      </div>

      <section aria-labelledby="titulo-especialistas">
        <h2 id="titulo-especialistas" className="text-lg font-bold">
          Especialistas{filtro ? ` que comentam ${filtro}` : ""} ({visiveis.length})
        </h2>
        {visiveis.length === 0 ? (
          <p className="mt-3 text-texto-suave">Nenhum especialista{filtro ? ` marcado em ${filtro}` : ""} ainda.</p>
        ) : (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2">
            {visiveis.map((e) => (
              <li key={e.id} className="card-3d flex flex-col gap-2 p-4" data-testid="especialista">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold">{e.nome}</h3>
                    <p className="text-sm text-texto-suave">
                      {NOME_PLATAFORMA[e.plataforma]}
                      {!e.ehMeu && ` · cadastrado por ${e.autorNome ?? "outra pessoa"}`}
                    </p>
                  </div>
                  {e.ehMeu && <BotaoExcluir acao={excluirEspecialista} id={e.id} descricao={e.nome} />}
                </div>
                {e.moedas.length > 0 && (
                  <p className="flex flex-wrap gap-1">
                    {e.moedas.map((s) => (
                      <span key={s} className="rounded-md px-2 py-0.5 font-mono text-xs vidro">
                        {s}
                      </span>
                    ))}
                  </p>
                )}
                {e.observacao && <p className="text-sm">{e.observacao}</p>}
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="botao-3d self-start text-sm"
                >
                  Abrir perfil ↗
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** "▲ +12,00% desde a anotação", verde ou vermelho. */
function DesdeAnotacao({ variacao }: { variacao: number | null }) {
  if (variacao === null) return null;
  const cor = variacao > 0 ? "text-alta" : variacao < 0 ? "text-queda" : "text-texto-suave";
  const seta = variacao > 0 ? "▲ " : variacao < 0 ? "▼ " : "";
  return (
    <span className={`font-semibold tabular-nums ${cor}`} data-testid="desde-anotacao">
      · {seta}
      {formatarPercentual(variacao)} desde a anotação
    </span>
  );
}

export function EspecialistasCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando especialistas" className="mt-6 flex flex-col gap-8">
      <div className="vidro h-12 rounded-xl" />
      <div className="card-3d h-64 opacity-70" />
    </div>
  );
}
