import "server-only";
import { createClient } from "@supabase/supabase-js";
import { configSupabase } from "./config";

/**
 * Cliente com a chave service_role: IGNORA o RLS.
 * Só para tarefas do servidor que nenhum usuário pode fazer (gravar cotações, cron).
 * Nunca importar em componente cliente (o "server-only" acima impede).
 */
export function criarClienteAdmin() {
  const { url } = configSupabase();
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY (veja docs/MANUAL-TECNICO.md, seção 5).");
  return createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
