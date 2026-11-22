import "server-only";
import { obterUsuario } from "./auth";
import type { Operacao } from "./carteira";
import { criarClienteServidor } from "./supabase/servidor";

type LinhaOperacao = {
  id: string;
  simbolo: string;
  tipo: "compra" | "venda";
  quantidade: number | string;
  preco_usd: number | string;
  data_operacao: string;
  observacao: string | null;
};

/** Operações do usuário logado (o RLS do banco garante que só vêm as dele). */
export async function listarOperacoes(): Promise<Operacao[]> {
  await obterUsuario();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("operacoes")
    .select("id, simbolo, tipo, quantidade, preco_usd, data_operacao, observacao")
    .order("data_operacao", { ascending: false })
    .order("criado_em", { ascending: false });
  if (error) throw new Error(`Falha ao ler operações: ${error.message}`);

  return (data as LinhaOperacao[]).map((l) => ({
    id: l.id,
    simbolo: l.simbolo,
    tipo: l.tipo,
    quantidade: Number(l.quantidade),
    precoUsd: Number(l.preco_usd),
    data: l.data_operacao,
    observacao: l.observacao,
  }));
}
