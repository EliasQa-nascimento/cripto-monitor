"use server";

import { refresh } from "next/cache";
import { obterUsuario } from "@/lib/auth";
import { hojeEmSaoPaulo, mensagemErroOperacao, validarOperacao } from "@/lib/carteira";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type CamposOperacao = {
  simbolo: string;
  tipo: string;
  quantidade: string;
  precoUsd: string;
  data: string;
  observacao: string;
};

export type EstadoOperacao = {
  erro: string | null;
  sucesso: string | null;
  /** Valores para o formulário mostrar de novo (mantidos quando dá erro). */
  campos: CamposOperacao;
};

export async function registrarOperacao(
  anterior: EstadoOperacao,
  form: FormData,
): Promise<EstadoOperacao> {
  await obterUsuario(); // Server Action se autoriza sozinha.

  const campos: CamposOperacao = {
    simbolo: String(form.get("simbolo") ?? ""),
    tipo: String(form.get("tipo") ?? ""),
    quantidade: String(form.get("quantidade") ?? ""),
    precoUsd: String(form.get("precoUsd") ?? ""),
    data: String(form.get("data") ?? ""),
    observacao: String(form.get("observacao") ?? ""),
  };

  const hoje = hojeEmSaoPaulo();
  const v = validarOperacao(campos, hoje);
  if (!v.ok) return { erro: v.erro, sucesso: null, campos };

  const { operacao } = v;
  const supabase = await criarClienteServidor();
  // user_id vem do próprio banco (default auth.uid()); o RLS confere.
  const { error } = await supabase.from("operacoes").insert({
    simbolo: operacao.simbolo,
    tipo: operacao.tipo,
    quantidade: operacao.quantidade,
    preco_usd: operacao.precoUsd,
    data_operacao: operacao.data,
    observacao: operacao.observacao,
  });
  if (error) return { erro: mensagemErroOperacao(error, operacao.simbolo), sucesso: null, campos };

  refresh();
  return {
    erro: null,
    sucesso: `${operacao.tipo === "compra" ? "Compra" : "Venda"} de ${operacao.simbolo} registrada.`,
    // Mantém moeda, tipo e data para lançar várias seguidas; limpa o resto.
    campos: { ...campos, quantidade: "", precoUsd: "", observacao: "" },
  };
}

export type EstadoExclusao = { erro: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function excluirOperacao(
  _anterior: EstadoExclusao,
  form: FormData,
): Promise<EstadoExclusao> {
  await obterUsuario();
  const id = String(form.get("id") ?? "");
  const simbolo = String(form.get("simbolo") ?? "");
  if (!UUID.test(id)) return { erro: "Operação inválida." };

  const supabase = await criarClienteServidor();
  // O RLS só deixa apagar as próprias operações; o gatilho barra se o saldo ficar negativo.
  const { error } = await supabase.from("operacoes").delete().eq("id", id);
  if (error) {
    const msg = mensagemErroOperacao(error, simbolo);
    return {
      erro: msg.startsWith("Você não tem")
        ? `Não dá para excluir: suas vendas de ${simbolo} ficariam maiores que as compras. Exclua a venda antes.`
        : msg,
    };
  }

  refresh();
  return { erro: null };
}
