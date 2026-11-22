/**
 * Conversão entre as cotações da tela e as linhas das tabelas
 * `cotacoes_atuais` / `cotacoes_diarias`. Puro: testado sem banco.
 */
import type { ResultadoCotacoes } from "./cotacoes";
import { MOEDAS } from "./moedas";

export type LinhaCotacao = {
  simbolo: string;
  preco_usd: number;
  preco_brl: number;
  variacao_4h: number | null;
  variacao_24h: number | null;
  volume_24h_usd: number | null;
  cambio_usd_brl: number;
};

const arred = (v: number | null, casas: number) =>
  v === null ? null : Math.round(v * 10 ** casas) / 10 ** casas;

/** Uma linha por moeda, no formato das colunas do banco. */
export function paraLinhas(dados: ResultadoCotacoes): LinhaCotacao[] {
  return dados.cotacoes.map((c) => ({
    simbolo: c.simbolo,
    preco_usd: c.precoUsd,
    preco_brl: c.precoBrl,
    variacao_4h: arred(c.variacao4h, 4), // numeric(12,4)
    variacao_24h: arred(c.variacao24h, 4),
    volume_24h_usd: arred(c.volume24hUsd, 2), // numeric(30,2)
    cambio_usd_brl: dados.cambio.usdBrl,
  }));
}

type LinhaSalva = { [K in keyof LinhaCotacao]: LinhaCotacao[K] | string } & { atualizado_em: string };

const num = (v: number | string | null) => (v === null ? null : Number(v));

/**
 * Monta de volta o resultado a partir do que está salvo. Só moedas que ainda
 * estão na lista, na ordem da lista. Horário = a linha mais antiga (honesto).
 */
export function deLinhas(linhas: readonly LinhaSalva[]): ResultadoCotacoes | null {
  const porSimbolo = new Map(linhas.map((l) => [String(l.simbolo), l]));
  const cotacoes: ResultadoCotacoes["cotacoes"] = [];
  const faltando: string[] = [];
  for (const m of MOEDAS) {
    const l = porSimbolo.get(m.simbolo);
    if (!l) {
      faltando.push(m.simbolo);
      continue;
    }
    cotacoes.push({
      simbolo: m.simbolo,
      nome: m.nome,
      precoUsd: Number(l.preco_usd),
      precoBrl: Number(l.preco_brl),
      variacao4h: num(l.variacao_4h),
      variacao24h: num(l.variacao_24h),
      volume24hUsd: num(l.volume_24h_usd),
    });
  }
  if (cotacoes.length === 0) return null;

  const usadas = linhas.filter((l) => MOEDAS.some((m) => m.simbolo === l.simbolo));
  const maisAntiga = usadas.reduce((a, l) => (l.atualizado_em < a ? l.atualizado_em : a), usadas[0].atualizado_em);
  return {
    cotacoes,
    faltando,
    cambio: { usdBrl: Number(usadas[0].cambio_usd_brl), origem: "banco" },
    atualizadoEm: new Date(maisAntiga).toISOString(),
  };
}
