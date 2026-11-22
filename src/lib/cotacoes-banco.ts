import "server-only";
import type { ResultadoCotacoes } from "./cotacoes";
import { deLinhas, paraLinhas } from "./cotacoes-reserva";
import { criarClienteAdmin } from "./supabase/admin";

/** Guarda o último preço de cada moeda (reserva para quando a API cair, F1). */
export async function salvarCotacoesAtuais(dados: ResultadoCotacoes): Promise<void> {
  const linhas = paraLinhas(dados).map((l) => ({ ...l, atualizado_em: dados.atualizadoEm }));
  const { error } = await criarClienteAdmin().from("cotacoes_atuais").upsert(linhas, { onConflict: "simbolo" });
  if (error) throw new Error(`Falha ao salvar cotacoes_atuais: ${error.message}`);
}

/** "Retrato" do dia (F5). Rodar de novo no mesmo dia só atualiza o retrato. */
export async function salvarRetratoDiario(dados: ResultadoCotacoes, data: string): Promise<number> {
  const linhas = paraLinhas(dados).map((l) => ({ ...l, data, capturado_em: dados.atualizadoEm }));
  const { error } = await criarClienteAdmin()
    .from("cotacoes_diarias")
    .upsert(linhas, { onConflict: "data,simbolo" });
  if (error) throw new Error(`Falha ao salvar cotacoes_diarias: ${error.message}`);
  return linhas.length;
}

/** Últimas cotações salvas, ou null se ainda não há nenhuma. */
export async function carregarCotacoesSalvas(): Promise<ResultadoCotacoes | null> {
  const { data, error } = await criarClienteAdmin()
    .from("cotacoes_atuais")
    .select("simbolo, preco_usd, preco_brl, variacao_4h, variacao_24h, volume_24h_usd, cambio_usd_brl, atualizado_em");
  if (error) throw new Error(`Falha ao ler cotacoes_atuais: ${error.message}`);
  return deLinhas(data ?? []);
}
