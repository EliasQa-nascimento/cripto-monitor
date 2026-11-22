import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

/**
 * Postgres em memória (PGlite) imitando o mínimo do Supabase:
 * papéis anon/authenticated/service_role, tabela auth.users e auth.uid().
 * Serve para testar as migrações e o RLS sem precisar de conta no Supabase.
 */
const PREPARO_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Igual ao Supabase: por padrão os papéis da API recebem acesso às tabelas novas.
  -- As migrações precisam restringir isso sozinhas.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
`;

export const PASTA_MIGRACOES = path.resolve(__dirname, "../../supabase/migrations");

export function lerMigracoes(): { nome: string; sql: string }[] {
  return readdirSync(PASTA_MIGRACOES)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((nome) => ({ nome, sql: readFileSync(path.join(PASTA_MIGRACOES, nome), "utf8") }));
}

export async function criarBanco(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(PREPARO_SUPABASE);
  await rodarMigracoes(db);
  return db;
}

export async function rodarMigracoes(db: PGlite) {
  for (const m of lerMigracoes()) {
    try {
      await db.exec(m.sql);
    } catch (e) {
      throw new Error(`Falha na migração ${m.nome}: ${(e as Error).message}`);
    }
  }
}

export async function criarUsuario(db: PGlite, email: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "insert into auth.users (email) values ($1) returning id",
    [email],
  );
  return r.rows[0].id;
}

type Papel = "anon" | "authenticated" | "service_role";

/** Executa `fn` numa transação como se fosse uma chamada da API do Supabase. */
export async function como<T>(
  db: PGlite,
  papel: Papel,
  userId: string | null,
  fn: (tx: Transaction) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${papel}`);
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    return fn(tx);
  });
}
