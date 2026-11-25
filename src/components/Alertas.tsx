import { connection } from "next/server";
import { alternarResumo, desconectarTelegram, excluirAlerta, reativarAlerta } from "@/app/alertas/acoes";
import { codigoConexao } from "@/lib/alertas";
import { listarAlertas } from "@/lib/alertas-servidor";
import { obterUsuario } from "@/lib/auth";
import { obterCotacoesDoServidor } from "@/lib/cotacoes-servidor";
import { formatarHorario, formatarUsd } from "@/lib/formatar";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { telegramConfigurado, usuarioDoBot } from "@/lib/telegram";
import { BotaoExcluir } from "./BotaoExcluir";
import { ConectarTelegram } from "./ConectarTelegram";
import { FormAlerta } from "./FormAlerta";

async function CartaoTelegram() {
  const usuario = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data: perfil } = await supabase
    .from("perfis")
    .select("telegram_chat_id, resumo_diario")
    .eq("id", usuario.id)
    .maybeSingle();
  const conectado = perfil?.telegram_chat_id != null;

  let link: string | null = null;
  if (!conectado && telegramConfigurado()) {
    try {
      link = `https://t.me/${await usuarioDoBot()}?start=${codigoConexao(usuario.id, process.env.TELEGRAM_BOT_TOKEN!)}`;
    } catch (e) {
      console.error("[telegram] getMe:", e instanceof Error ? e.message : e);
    }
  }

  return (
    <section aria-labelledby="titulo-telegram" className="vidro flex flex-col gap-3 rounded-xl p-4 sm:p-6">
      <h2 id="titulo-telegram" className="text-lg font-bold">
        Telegram
      </h2>
      {conectado ? (
        <>
          <p data-testid="telegram-status">✅ Conectado. Os alertas chegam no seu Telegram.</p>
          <div className="flex flex-wrap items-center gap-3">
            <form action={alternarResumo}>
              <input type="hidden" name="ligar" value={perfil?.resumo_diario ? "nao" : "sim"} />
              <button type="submit" className="aba-3d text-sm">
                {perfil?.resumo_diario ? "🔔 Resumo das 9h: ligado (desligar)" : "🔕 Resumo das 9h: desligado (ligar)"}
              </button>
            </form>
            <form action={desconectarTelegram}>
              <button type="submit" className="text-sm font-semibold text-queda underline underline-offset-2">
                Desconectar
              </button>
            </form>
          </div>
        </>
      ) : link ? (
        <>
          <p data-testid="telegram-status">Conecte o Telegram para receber os alertas e o resumo das 9h.</p>
          <ConectarTelegram link={link} />
        </>
      ) : (
        <p data-testid="telegram-status" className="text-texto-suave">
          O bot do Telegram ainda não foi configurado. Os alertas aparecem aqui como &quot;disparado&quot;.
        </p>
      )}
    </section>
  );
}

/** Conteúdo da página de alertas: lê sessão, banco e cotações → dentro de <Suspense>. */
export async function Alertas() {
  await connection();
  const [alertas, cotacoes] = await Promise.all([listarAlertas(), obterCotacoesDoServidor()]);
  const precos = Object.fromEntries(
    cotacoes.tipo === "erro" ? [] : cotacoes.dados.cotacoes.map((c) => [c.simbolo, c.precoUsd]),
  );
  const pendentes = alertas.filter((a) => !a.disparadoEm);
  const disparados = alertas.filter((a) => a.disparadoEm);

  const item = (a: (typeof alertas)[number]) => {
    const descricao = `alerta de ${a.simbolo} ${a.direcao} de ${formatarUsd(a.precoAlvoUsd)}`;
    return (
      <li
        key={a.id}
        className="card-3d flex flex-wrap items-center justify-between gap-3 px-4 py-3"
        data-testid="alerta"
        data-estado={a.disparadoEm ? "disparado" : "pendente"}
      >
        <div className="flex flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2">
            <span aria-hidden="true">{a.direcao === "acima" ? "📈" : "📉"}</span>
            <strong className="font-mono">{a.simbolo}</strong>
            <span>
              {a.direcao} de <span className="tabular-nums">{formatarUsd(a.precoAlvoUsd)}</span>
            </span>
          </p>
          <p className="text-xs text-texto-suave">
            {a.disparadoEm
              ? `Disparado em ${formatarHorario(a.disparadoEm)}`
              : precos[a.simbolo]
                ? `Agora: ${formatarUsd(precos[a.simbolo])}`
                : "Aguardando"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {a.disparadoEm && (
            <form action={reativarAlerta}>
              <input type="hidden" name="id" value={a.id} />
              <button type="submit" className="aba-3d min-h-11 text-sm" aria-label={`Reativar ${descricao}`}>
                ↺ Reativar
              </button>
            </form>
          )}
          <BotaoExcluir acao={excluirAlerta} id={a.id} descricao={descricao} />
        </div>
      </li>
    );
  };

  return (
    <div className="mt-6 flex flex-col gap-8">
      <CartaoTelegram />
      <FormAlerta precosUsd={precos} />

      <section aria-labelledby="titulo-pendentes">
        <h2 id="titulo-pendentes" className="text-lg font-bold">
          Esperando ({pendentes.length})
        </h2>
        {pendentes.length === 0 ? (
          <p className="mt-3 text-texto-suave">Nenhum alerta esperando.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">{pendentes.map(item)}</ul>
        )}
        <p className="mt-2 text-xs text-texto-suave">
          Os alertas são conferidos a cada 15 minutos, mesmo com o app fechado (e também quando alguém abre o
          app). O aviso chega em até uns 15 minutos depois de o preço passar do valor.
        </p>
      </section>

      {disparados.length > 0 && (
        <section aria-labelledby="titulo-disparados">
          <h2 id="titulo-disparados" className="text-lg font-bold">
            Já disparados ({disparados.length})
          </h2>
          <ul className="mt-3 flex flex-col gap-3">{disparados.map(item)}</ul>
          <p className="mt-2 text-xs text-texto-suave">
            &quot;Reativar&quot; volta o alerta para Esperando. Se o preço ainda estiver do lado do alvo, ele avisa de
            novo na próxima conferência.
          </p>
        </section>
      )}
    </div>
  );
}

export function AlertasCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando alertas" className="mt-6 flex flex-col gap-8">
      <div className="vidro h-28 rounded-xl" />
      <div className="card-3d h-64 opacity-70" />
    </div>
  );
}
