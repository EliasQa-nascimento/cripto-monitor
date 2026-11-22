"use server";

import { redirect } from "next/navigation";
import { mensagemDeErro, validarCampos, type EstadoLogin } from "@/lib/login";
import { destinoSeguro, ROTA_LOGIN } from "@/lib/rotas";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export async function entrar(_anterior: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const emailDigitado = String(form.get("email") ?? "");
  const senha = String(form.get("senha") ?? "");

  const campos = validarCampos(emailDigitado, senha);
  if (!campos.ok) return { erro: campos.erro, email: emailDigitado };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email: campos.email, password: senha });
  if (error) return { erro: mensagemDeErro(error), email: campos.email };

  redirect(destinoSeguro(String(form.get("proximo") ?? "")));
}

export async function sair() {
  const supabase = await criarClienteServidor();
  // "local": sai só deste aparelho (sair no PC não derruba o celular).
  await supabase.auth.signOut({ scope: "local" });
  redirect(ROTA_LOGIN);
}
