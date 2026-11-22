import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase } from "./config";

/**
 * Cliente do Supabase para Server Components e Server Actions.
 * Usa a chave pública: o RLS do banco decide o que cada usuário vê.
 */
export async function criarClienteServidor() {
  // cookies() primeiro: marca o trecho como "só na hora do acesso" antes de qualquer coisa.
  const loja = await cookies();
  const { url, chave } = configSupabase();

  return createServerClient(url, chave, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Server Component não pode gravar cookie. Tudo bem: o proxy renova a sessão.
        }
      },
    },
  });
}
