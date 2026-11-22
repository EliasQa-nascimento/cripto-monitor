import "server-only";
import { obterUsuario } from "./auth";
import type { Anotacao, Especialista, Plataforma } from "./especialistas";
import { criarClienteServidor } from "./supabase/servidor";

/** Lista compartilhada (os dois veem). `ehMeu` decide quem pode excluir. */
export async function listarEspecialistas(): Promise<Especialista[]> {
  const { id: eu } = await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("especialistas")
    .select("id, user_id, nome, plataforma, url, moedas, observacao")
    .order("nome");
  if (error) throw new Error(`Falha ao ler especialistas: ${error.message}`);
  return (data ?? []).map((l) => ({
    id: l.id,
    nome: l.nome,
    plataforma: l.plataforma as Plataforma,
    url: l.url,
    moedas: l.moedas ?? [],
    observacao: l.observacao,
    ehMeu: l.user_id === eu,
  }));
}

/** Anotações minhas + as compartilhadas pelo outro (o RLS filtra). Opcional: só de uma moeda. */
export async function listarAnotacoes(simbolo?: string): Promise<Anotacao[]> {
  const { id: eu } = await obterUsuario();
  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("anotacoes")
    .select("id, user_id, simbolo, texto, especialista_id, preco_usd_na_hora, compartilhada, criado_em, especialistas(nome)")
    .order("criado_em", { ascending: false })
    .limit(200);
  if (simbolo) consulta = consulta.eq("simbolo", simbolo);
  const { data, error } = await consulta;
  if (error) throw new Error(`Falha ao ler anotações: ${error.message}`);

  return (data ?? []).map((l) => {
    const esp = l.especialistas as { nome: string } | { nome: string }[] | null;
    const nomeEsp = Array.isArray(esp) ? (esp[0]?.nome ?? null) : (esp?.nome ?? null);
    return {
      id: l.id,
      simbolo: l.simbolo,
      texto: l.texto,
      especialistaId: l.especialista_id,
      especialistaNome: nomeEsp,
      precoUsdNaHora: l.preco_usd_na_hora === null ? null : Number(l.preco_usd_na_hora),
      compartilhada: l.compartilhada,
      criadoEm: l.criado_em,
      ehMinha: l.user_id === eu,
    };
  });
}
