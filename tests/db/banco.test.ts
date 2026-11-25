// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { MOEDAS } from "@/lib/moedas";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PASTA_MIGRACOES, como, criarBanco, criarUsuario, rodarMigracoes } from "./supabase-simulado";

let db: PGlite;
let elias: string;
let carlos: string;

beforeEach(async () => {
  db = await criarBanco();
  elias = await criarUsuario(db, "elias@exemplo.com");
  carlos = await criarUsuario(db, "carlos@exemplo.com");
}, 30_000);

const comprar = (uid: string, simbolo: string, qtd: number, preco: number) =>
  como(db, "authenticated", uid, (tx) =>
    tx.query(
      "insert into operacoes (simbolo, tipo, quantidade, preco_usd) values ($1, 'compra', $2, $3) returning id",
      [simbolo, qtd, preco],
    ),
  );

const vender = (uid: string, simbolo: string, qtd: number, preco: number) =>
  como(db, "authenticated", uid, (tx) =>
    tx.query(
      "insert into operacoes (simbolo, tipo, quantidade, preco_usd) values ($1, 'venda', $2, $3) returning id",
      [simbolo, qtd, preco],
    ),
  );

describe("migrações", () => {
  it("podem ser rodadas de novo sem erro (idempotentes)", async () => {
    await expect(rodarMigracoes(db)).resolves.toBeUndefined();
  });

  it("a tabela moedas tem exatamente a lista de src/lib/moedas.ts", async () => {
    const r = await db.query<{ simbolo: string; par: string }>(
      "select simbolo, par from moedas order by simbolo",
    );
    const esperado = MOEDAS.map((m) => ({ simbolo: m.simbolo, par: m.par })).sort((a, b) =>
      a.simbolo.localeCompare(b.simbolo),
    );
    expect(r.rows).toEqual(esperado);
  });

  it("o verificar.sql do guia mostra tudo OK", async () => {
    const sql = readFileSync(path.resolve(PASTA_MIGRACOES, "../verificar.sql"), "utf8");
    const [itens, moedas, perfis] = (await db.exec(sql)) as { rows: Record<string, unknown>[] }[];
    for (const linha of itens.rows) {
      expect(linha.existe, String(linha.item)).toBe("OK");
      expect(["OK", "—"], String(linha.item)).toContain(linha.rls);
    }
    expect(Number(moedas.rows[0].total_moedas)).toBe(MOEDAS.length);
    expect(perfis.rows).toHaveLength(2);
  });

  it("todas as tabelas do app têm RLS ligado", async () => {
    const r = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r'`,
    );
    expect(r.rows.length).toBeGreaterThanOrEqual(8);
    for (const t of r.rows) expect(t.relrowsecurity, t.relname).toBe(true);
  });
});

describe("perfis", () => {
  it("são criados automaticamente ao criar o usuário", async () => {
    const r = await db.query<{ nome: string }>("select nome from perfis where id = $1", [elias]);
    expect(r.rows[0]?.nome).toBe("elias");
  });

  it("cada um vê só o próprio perfil", async () => {
    const r = await como(db, "authenticated", elias, (tx) => tx.query("select id from perfis"));
    expect(r.rows).toEqual([{ id: elias }]);
  });
});

describe("visitante sem login (anon)", () => {
  it("não lê nenhuma tabela", async () => {
    for (const tabela of ["operacoes", "moedas", "cotacoes_atuais", "especialistas", "posicoes"]) {
      await expect(
        como(db, "anon", null, (tx) => tx.query(`select * from ${tabela}`)),
        tabela,
      ).rejects.toThrow(/permission denied/);
    }
  });
});

describe("operações (F3 + F4)", () => {
  it("Carlos não vê, não edita e não apaga as operações do Elias", async () => {
    const { rows } = await comprar(elias, "BTC", 1, 50_000);
    const id = (rows[0] as { id: string }).id;

    const vistas = await como(db, "authenticated", carlos, (tx) => tx.query("select * from operacoes"));
    expect(vistas.rows).toHaveLength(0);

    const editadas = await como(db, "authenticated", carlos, (tx) =>
      tx.query("update operacoes set quantidade = 999 where id = $1", [id]),
    );
    expect(editadas.affectedRows).toBe(0);

    const apagadas = await como(db, "authenticated", carlos, (tx) =>
      tx.query("delete from operacoes where id = $1", [id]),
    );
    expect(apagadas.affectedRows).toBe(0);
  });

  it("não deixa gravar operação em nome de outra pessoa", async () => {
    await expect(
      como(db, "authenticated", carlos, (tx) =>
        tx.query(
          "insert into operacoes (user_id, simbolo, tipo, quantidade, preco_usd) values ($1, 'BTC', 'compra', 1, 1)",
          [elias],
        ),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("bloqueia vender mais do que tem", async () => {
    await comprar(elias, "ETH", 2, 3000);
    await expect(vender(elias, "ETH", 3, 3500)).rejects.toThrow(/Saldo insuficiente de ETH/);
    await expect(vender(elias, "ETH", 2, 3500)).resolves.toBeDefined();
  });

  it("bloqueia vender sem nunca ter comprado", async () => {
    await expect(vender(elias, "SOL", 1, 100)).rejects.toThrow(/Saldo insuficiente/);
  });

  it("bloqueia apagar uma compra se isso deixar o saldo negativo", async () => {
    const { rows } = await comprar(elias, "AAVE", 5, 100);
    const id = (rows[0] as { id: string }).id;
    await vender(elias, "AAVE", 4, 120);
    await expect(
      como(db, "authenticated", elias, (tx) => tx.query("delete from operacoes where id = $1", [id])),
    ).rejects.toThrow(/Saldo insuficiente/);
  });

  it("recusa moeda fora da lista e quantidade zero", async () => {
    await expect(comprar(elias, "DOGE", 1, 1)).rejects.toThrow(/foreign key/);
    await expect(comprar(elias, "BTC", 0, 1)).rejects.toThrow(/check constraint/);
  });

  it("a visão posicoes calcula quantidade e preço médio só do próprio usuário", async () => {
    await comprar(elias, "BTC", 1, 40_000);
    await comprar(elias, "BTC", 1, 60_000);
    await vender(elias, "BTC", 0.5, 70_000);
    await comprar(carlos, "BTC", 10, 1);

    const r = await como(db, "authenticated", elias, (tx) =>
      tx.query<{ quantidade: string; preco_medio_usd: string }>(
        "select quantidade, preco_medio_usd from posicoes where simbolo = 'BTC'",
      ),
    );
    expect(r.rows).toHaveLength(1);
    expect(Number(r.rows[0].quantidade)).toBe(1.5);
    expect(Number(r.rows[0].preco_medio_usd)).toBe(50_000);
  });

  it("apagar o usuário apaga as operações dele sem travar na checagem de saldo", async () => {
    await comprar(elias, "BNB", 3, 600);
    await vender(elias, "BNB", 3, 700);
    await db.query("delete from auth.users where id = $1", [elias]);
    const r = await db.query("select * from operacoes");
    expect(r.rows).toHaveLength(0);
  });
});

describe("cotações", () => {
  it("usuário logado lê, mas não grava", async () => {
    await expect(
      como(db, "authenticated", elias, (tx) =>
        tx.query(
          "insert into cotacoes_atuais (simbolo, preco_usd, preco_brl, cambio_usd_brl) values ('BTC', 1, 5, 5)",
        ),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("o servidor (service_role) grava e o usuário lê", async () => {
    await como(db, "service_role", null, (tx) =>
      tx.query(
        "insert into cotacoes_atuais (simbolo, preco_usd, preco_brl, cambio_usd_brl) values ('BTC', 100000, 550000, 5.5)",
      ),
    );
    const r = await como(db, "authenticated", carlos, (tx) =>
      tx.query<{ preco_brl: string }>("select preco_brl from cotacoes_atuais"),
    );
    expect(Number(r.rows[0].preco_brl)).toBe(550000);
  });

  it("retrato diário não duplica a mesma moeda no mesmo dia", async () => {
    const inserir = () =>
      como(db, "service_role", null, (tx) =>
        tx.query(
          "insert into cotacoes_diarias (data, simbolo, preco_usd, preco_brl, cambio_usd_brl) values ('2026-11-22', 'ETH', 1, 5, 5)",
        ),
      );
    await inserir();
    await expect(inserir()).rejects.toThrow(/duplicate key/);
  });
});

describe("alertas", () => {
  it("cada um vê só os próprios", async () => {
    await como(db, "authenticated", elias, (tx) =>
      tx.query("insert into alertas (simbolo, direcao, preco_alvo_usd) values ('BTC', 'acima', 120000)"),
    );
    const r = await como(db, "authenticated", carlos, (tx) => tx.query("select * from alertas"));
    expect(r.rows).toHaveLength(0);
  });

  it("reativar (item 10): o dono volta o disparado para pendente; outra pessoa não consegue", async () => {
    const { rows } = await como(db, "authenticated", elias, (tx) =>
      tx.query<{ id: string }>(
        "insert into alertas (simbolo, direcao, preco_alvo_usd, disparado_em) values ('BTC', 'acima', 1, now()) returning id",
      ),
    );
    const id = rows[0].id;
    const reativar = (uid: string) =>
      como(db, "authenticated", uid, (tx) => tx.query("update alertas set disparado_em = null where id = $1", [id]));

    expect((await reativar(carlos)).affectedRows).toBe(0);
    expect((await reativar(elias)).affectedRows).toBe(1);
    const r = await db.query<{ disparado_em: string | null }>("select disparado_em from alertas where id = $1", [id]);
    expect(r.rows[0].disparado_em).toBeNull();
  });
});

describe("especialistas e anotações (Etapa 6)", () => {
  it("lista de especialistas é compartilhada, mas só o dono apaga", async () => {
    const { rows } = await como(db, "authenticated", elias, (tx) =>
      tx.query<{ id: string }>(
        "insert into especialistas (nome, url, moedas) values ('Fulano', 'https://instagram.com/fulano', '{BTC,SOL}') returning id",
      ),
    );
    const vistos = await como(db, "authenticated", carlos, (tx) => tx.query("select nome from especialistas"));
    expect(vistos.rows).toEqual([{ nome: "Fulano" }]);

    const apagados = await como(db, "authenticated", carlos, (tx) =>
      tx.query("delete from especialistas where id = $1", [rows[0].id]),
    );
    expect(apagados.affectedRows).toBe(0);
  });

  it("recusa link que não seja https", async () => {
    await expect(
      como(db, "authenticated", elias, (tx) =>
        tx.query("insert into especialistas (nome, url) values ('X', 'javascript:alert(1)')"),
      ),
    ).rejects.toThrow(/check constraint/);
  });

  it("anotação privada só o dono vê; compartilhada todos veem", async () => {
    await como(db, "authenticated", elias, (tx) =>
      tx.query(
        "insert into anotacoes (simbolo, texto, compartilhada) values ('SOL', 'privada', false), ('SOL', 'publica', true)",
      ),
    );
    const doCarlos = await como(db, "authenticated", carlos, (tx) => tx.query("select texto from anotacoes"));
    expect(doCarlos.rows).toEqual([{ texto: "publica" }]);
    const doElias = await como(db, "authenticated", elias, (tx) => tx.query("select texto from anotacoes"));
    expect(doElias.rows).toHaveLength(2);
  });
});

describe("nomes_dos_usuarios (item 7)", () => {
  it("logado recebe só id e nome de todos (sem o Telegram)", async () => {
    await db.query("update perfis set telegram_chat_id = 123 where id = $1", [carlos]);
    const r = await como(db, "authenticated", elias, (tx) =>
      tx.query<Record<string, unknown>>("select * from nomes_dos_usuarios() order by nome"),
    );
    expect(r.rows).toEqual([
      { id: carlos, nome: "carlos" },
      { id: elias, nome: "elias" },
    ]);
  });

  it("visitante sem login não consegue chamar", async () => {
    await expect(
      como(db, "anon", null, (tx) => tx.query("select * from nomes_dos_usuarios()")),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("3ª pessoa", () => {
  it("ganha perfil próprio e não vê carteira, alertas nem perfil dos outros", async () => {
    const terceira = await criarUsuario(db, "terceira@exemplo.com");
    await comprar(elias, "BTC", 1, 50_000);
    await comprar(carlos, "ETH", 2, 3_000);
    await como(db, "authenticated", carlos, (tx) =>
      tx.query("insert into alertas (simbolo, direcao, preco_alvo_usd) values ('BTC', 'acima', 120000)"),
    );

    const ver = (tabela: string) =>
      como(db, "authenticated", terceira, (tx) => tx.query(`select * from ${tabela}`));
    expect((await ver("operacoes")).rows).toHaveLength(0);
    expect((await ver("posicoes")).rows).toHaveLength(0);
    expect((await ver("alertas")).rows).toHaveLength(0);
    expect((await ver("perfis")).rows).toEqual([expect.objectContaining({ id: terceira, nome: "terceira" })]);

    // E a carteira dela também fica só dela.
    await comprar(terceira, "SOL", 3, 100);
    const doElias = await como(db, "authenticated", elias, (tx) =>
      tx.query("select * from operacoes where simbolo = 'SOL'"),
    );
    expect(doElias.rows).toHaveLength(0);
  });

  it("vê os especialistas e as anotações compartilhadas de todos, mas não as privadas", async () => {
    const terceira = await criarUsuario(db, "terceira@exemplo.com");
    await como(db, "authenticated", elias, (tx) =>
      tx.query("insert into especialistas (nome, url) values ('Fulano', 'https://instagram.com/fulano')"),
    );
    await como(db, "authenticated", elias, (tx) =>
      tx.query("insert into anotacoes (simbolo, texto, compartilhada) values ('SOL', 'do elias', true), ('SOL', 'secreta', false)"),
    );
    await como(db, "authenticated", carlos, (tx) =>
      tx.query("insert into anotacoes (simbolo, texto, compartilhada) values ('BTC', 'do carlos', true)"),
    );

    const esp = await como(db, "authenticated", terceira, (tx) => tx.query("select nome from especialistas"));
    expect(esp.rows).toEqual([{ nome: "Fulano" }]);
    const notas = await como(db, "authenticated", terceira, (tx) =>
      tx.query<{ texto: string }>("select texto from anotacoes order by texto"),
    );
    expect(notas.rows.map((n) => n.texto)).toEqual(["do carlos", "do elias"]);
  });
});
