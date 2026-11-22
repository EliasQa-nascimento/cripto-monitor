"use server";

import { refresh } from "next/cache";
import { obterUsuario } from "@/lib/auth";
import { carregarCotacoesSalvas } from "@/lib/cotacoes-banco";
import { ehUuid, validarAnotacao, validarEspecialista } from "@/lib/especialistas";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoForm = {
  erro: string | null;
  sucesso: string | null;
  versao: number;
  /** O que foi digitado, para o formulário não se apagar quando dá erro. */
  campos?: Record<string, string | string[] | boolean>;
};
type EstadoExclusao = { erro: string | null };

const FALHA = "Não foi possível salvar agora. Tente de novo em instantes.";

export async function cadastrarEspecialista(anterior: EstadoForm, form: FormData): Promise<EstadoForm> {
  await obterUsuario();
  const campos = {
    nome: String(form.get("nome") ?? ""),
    plataforma: String(form.get("plataforma") ?? "auto"),
    url: String(form.get("url") ?? ""),
    moedas: form.getAll("moedas").map(String),
    observacao: String(form.get("observacao") ?? ""),
  };
  const v = validarEspecialista(campos);
  if (!v.ok) return { erro: v.erro, sucesso: null, versao: anterior.versao, campos };

  const e = v.especialista;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("especialistas").insert({
    nome: e.nome,
    plataforma: e.plataforma,
    url: e.url,
    moedas: e.moedas,
    observacao: e.observacao,
  });
  if (error) {
    console.error("[especialistas] falha ao cadastrar:", error.code, error.message);
    return { erro: FALHA, sucesso: null, versao: anterior.versao, campos };
  }

  refresh();
  // versao muda → o formulário é recriado limpo.
  return { erro: null, sucesso: `${e.nome} cadastrado.`, versao: anterior.versao + 1 };
}

export async function criarAnotacao(anterior: EstadoForm, form: FormData): Promise<EstadoForm> {
  await obterUsuario();
  const campos = {
    simbolo: String(form.get("simbolo") ?? ""),
    texto: String(form.get("texto") ?? ""),
    especialistaId: String(form.get("especialistaId") ?? ""),
    compartilhada: form.get("compartilhada") === "on",
  };
  const v = validarAnotacao(campos);
  if (!v.ok) return { erro: v.erro, sucesso: null, versao: anterior.versao, campos };

  const a = v.anotacao;
  // Preço do momento (a reserva no banco é atualizada a cada minuto de uso). Se faltar, fica sem.
  let preco: number | null = null;
  try {
    preco = (await carregarCotacoesSalvas())?.cotacoes.find((c) => c.simbolo === a.simbolo)?.precoUsd ?? null;
  } catch {
    preco = null;
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("anotacoes").insert({
    simbolo: a.simbolo,
    texto: a.texto,
    especialista_id: a.especialistaId,
    compartilhada: a.compartilhada,
    preco_usd_na_hora: preco,
  });
  if (error) {
    console.error("[anotacoes] falha ao salvar:", error.code, error.message);
    return { erro: FALHA, sucesso: null, versao: anterior.versao, campos };
  }

  refresh();
  return { erro: null, sucesso: `Anotação sobre ${a.simbolo} salva.`, versao: anterior.versao + 1 };
}

async function excluirDe(tabela: "especialistas" | "anotacoes", form: FormData): Promise<EstadoExclusao> {
  await obterUsuario();
  const id = String(form.get("id") ?? "");
  if (!ehUuid(id)) return { erro: "Registro inválido." };
  const supabase = await criarClienteServidor();
  // O RLS só deixa apagar o que é seu: apagar o de outro não afeta nenhuma linha.
  const { error, count } = await supabase.from(tabela).delete({ count: "exact" }).eq("id", id);
  if (error) return { erro: "Não foi possível excluir agora." };
  if (count === 0) return { erro: "Só quem cadastrou pode excluir." };
  refresh();
  return { erro: null };
}

export async function excluirEspecialista(_a: EstadoExclusao, form: FormData) {
  return excluirDe("especialistas", form);
}

export async function excluirAnotacao(_a: EstadoExclusao, form: FormData) {
  return excluirDe("anotacoes", form);
}
