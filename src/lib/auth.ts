import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ROTA_LOGIN } from "./rotas";
import { criarClienteServidor } from "./supabase/servidor";

export type Usuario = { id: string; nome: string };

/**
 * 2ª trava do login: confere a sessão no servidor e devolve só o necessário.
 * Sem login → /login. Chamar sempre dentro de <Suspense> (lê cookies).
 * cache() evita repetir a conferência na mesma requisição.
 */
export const obterUsuario = cache(async (): Promise<Usuario> => {
  // O Supabase consulta o relógio (validade do token): só pode rodar na hora do acesso.
  // Sem isto o Next acusa "Date.now() while prerendering".
  await connection();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) redirect(ROTA_LOGIN);

  // O RLS só deixa ler o próprio perfil.
  const { data: perfil } = await supabase.from("perfis").select("nome").eq("id", id).maybeSingle();
  const email = typeof data.claims.email === "string" ? data.claims.email : "";
  return { id, nome: perfil?.nome || email.split("@")[0] || "você" };
});
