import "server-only";
import { obterUsuario } from "./auth";
import type { Anotacao, Especialista, Plataforma } from "./especialistas";
import { criarClienteServidor } from "./supabase/servidor";

/**
 * id → nome de todas as pessoas do app (função `nomes_dos_usuarios`, que não expõe o Telegram).
 * Se a função ainda não existir no banco, devolve vazio e a tela mostra "outra pessoa".
 */
async function nomesDosUsuarios(): Promise<Map<string, string>> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("nomes_dos_usuarios");
  if (error) {
    console.error("[especialistas] nomes_dos_usuarios:", error.code, error.message);
    return new Map();
  }
  return new Map(((data ?? []) as { id: string; nome: string | null }[]).filter((l) => l.nome).map((l) => [l.id, l.nome!]));
}

/** Lista compartilhada (todos veem). `ehMeu` decide quem pode excluir. */
export async function listarEspecialistas(): Promise<Especialista[]> {
  const { id: eu } = await obterUsuario();
  const supabase = await criarClienteServidor();
  const [{ data, error }, nomes] = await Promise.all([
    supabase.from("especialistas").select("id, user_id, nome, plataforma, url, moedas, observacao").order("nome"),
    nomesDosUsuarios(),
  ]);
  if (error) throw new Error(`Falha ao ler especialistas: ${error.message}`);
  return (data ?? []).map((l) => ({
    id: l.id,
    nome: l.nome,
    plataforma: l.plataforma as Plataforma,
    url: l.url,
    moedas: l.moedas ?? [],
    observacao: l.observacao,
    ehMeu: l.user_id === eu,
    autorNome: nomes.get(l.user_id) ?? null,
  }));
}

/** Anotações minhas + as compartilhadas pelos outros (o RLS filtra). Opcional: só de uma moeda. */
export async function listarAnotacoes(simbolo?: string): Promise<Anotacao[]> {
  const { id: eu } = await obterUsuario();
  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("anotacoes")
    .select("id, user_id, simbolo, texto, especialista_id, preco_usd_na_hora, compartilhada, criado_em, especialistas(nome)")
    .order("criado_em", { ascending: false })
    .limit(200);
  if (simbolo) consulta = consulta.eq("simbolo", simbolo);
  const [{ data, error }, nomes] = await Promise.all([consulta, nomesDosUsuarios()]);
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
      autorNome: nomes.get(l.user_id) ?? null,
    };
  });
}
