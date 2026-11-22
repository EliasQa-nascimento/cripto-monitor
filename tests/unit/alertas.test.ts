import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  acharChatDoCodigo,
  alertaDisparou,
  codigoConexao,
  escaparHtml,
  mensagemAlerta,
  resumoDiario,
  validarAlerta,
} from "@/lib/alertas";
import type { Cotacao } from "@/lib/cotacoes";
import { enviarMensagem, TelegramErro } from "@/lib/telegram";

describe("alertaDisparou", () => {
  it("acima: dispara no valor exato e acima", () => {
    expect(alertaDisparou("acima", 100, 99.99)).toBe(false);
    expect(alertaDisparou("acima", 100, 100)).toBe(true);
    expect(alertaDisparou("acima", 100, 150)).toBe(true);
  });
  it("abaixo: dispara no valor exato e abaixo", () => {
    expect(alertaDisparou("abaixo", 100, 100.01)).toBe(false);
    expect(alertaDisparou("abaixo", 100, 100)).toBe(true);
    expect(alertaDisparou("abaixo", 100, 50)).toBe(true);
  });
});

describe("validarAlerta", () => {
  it("aceita e lê o preço brasileiro", () => {
    expect(validarAlerta({ simbolo: "btc", direcao: "abaixo", preco: "58.000,50" })).toEqual({
      ok: true,
      alerta: { simbolo: "BTC", direcao: "abaixo", precoAlvoUsd: 58000.5 },
    });
  });
  it.each([
    [{ simbolo: "DOGE" }, "Escolha uma moeda da lista."],
    [{ direcao: "igual" }, "Escolha se é acima ou abaixo."],
    [{ preco: "0" }, "Digite o preço em dólar, maior que zero."],
    [{ preco: "" }, "Digite o preço em dólar, maior que zero."],
  ])("recusa %o", (troca, erro) => {
    expect(validarAlerta({ simbolo: "BTC", direcao: "acima", preco: "1", ...troca })).toEqual({ ok: false, erro });
  });
});

const cot = (simbolo: string, v24: number | null, preco = 10): Cotacao => ({
  simbolo,
  nome: simbolo,
  precoUsd: preco,
  precoBrl: preco * 5,
  variacao4h: null,
  variacao24h: v24,
  volume24hUsd: null,
});

describe("mensagens", () => {
  it("alerta mostra moeda, alvo e preço atual, com aviso", () => {
    const m = mensagemAlerta({ simbolo: "BTC", direcao: "acima", precoAlvoUsd: 60000 }, 60500);
    expect(m).toContain("<b>BTC</b> passou de US$");
    expect(m).toContain("Preço agora:");
    expect(m).toContain("não é recomendação");
  });

  it("resumo: top 3 altas e top 3 quedas, sem moedas sem dado", () => {
    const r = resumoDiario(
      [cot("A", 5), cot("B", 1), cot("C", 9), cot("D", 3), cot("E", -1), cot("F", -7), cot("G", null), cot("H", -2), cot("I", -9)],
      "22/11/2026",
    );
    const altas = r.split("Maiores quedas")[0];
    const quedas = r.split("Maiores quedas")[1];
    expect(altas.indexOf("<b>C</b>")).toBeLessThan(altas.indexOf("<b>A</b>"));
    expect(altas).toContain("<b>D</b>");
    expect(altas).not.toContain("<b>B</b>"); // só 3
    expect(quedas.indexOf("<b>I</b>")).toBeLessThan(quedas.indexOf("<b>F</b>"));
    expect(quedas).toContain("<b>H</b>");
    expect(quedas).not.toContain("<b>E</b>");
    expect(r).not.toContain("<b>G</b>");
    expect(r).toContain("22/11/2026");
  });

  it("resumo sem quedas avisa", () => {
    expect(resumoDiario([cot("A", 1)], "x")).toContain("nenhuma moeda em queda");
  });

  it("escapa HTML", () => {
    expect(escaparHtml("<b>&</b>")).toBe("&lt;b&gt;&amp;&lt;/b&gt;");
  });
});

describe("conexão com o Telegram", () => {
  const codigo = codigoConexao("11111111-1111-4111-8111-111111111111", "segredo");

  it("código: estável, curto, só caracteres permitidos e diferente por usuário", () => {
    expect(codigo).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(codigoConexao("11111111-1111-4111-8111-111111111111", "segredo")).toBe(codigo);
    expect(codigoConexao("22222222-2222-4222-8222-222222222222", "segredo")).not.toBe(codigo);
  });

  it("acha o chat do /start com o código certo, o mais recente, só em conversa privada", () => {
    const updates = [
      { update_id: 1, message: { text: `/start ${codigo}`, chat: { id: 10, type: "private" } } },
      { update_id: 2, message: { text: "/start outro", chat: { id: 20, type: "private" } } },
      { update_id: 3, message: { text: `/start ${codigo}`, chat: { id: 30, type: "group" } } },
      { update_id: 4, message: { text: `/start ${codigo}`, chat: { id: 40, type: "private" } } },
    ];
    expect(acharChatDoCodigo(updates, codigo)).toBe(40);
    expect(acharChatDoCodigo(updates.slice(1, 3), codigo)).toBeNull();
    expect(acharChatDoCodigo([], codigo)).toBeNull();
  });
});

describe("cliente do Telegram", () => {
  beforeEach(() => vi.stubEnv("TELEGRAM_BOT_TOKEN", "123:TOKEN-SECRETO"));
  afterEach(() => vi.unstubAllEnvs());

  it("manda sendMessage em HTML para o chat", async () => {
    const buscador = vi.fn(async () => Response.json({ ok: true, result: {} }));
    await enviarMensagem(42, "<b>oi</b>", buscador as unknown as typeof fetch);
    const [url, init] = buscador.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/bot123:TOKEN-SECRETO/sendMessage");
    expect(JSON.parse(String(init.body))).toMatchObject({ chat_id: 42, text: "<b>oi</b>", parse_mode: "HTML" });
  });

  it("erro do Telegram não vaza o token na mensagem", async () => {
    const buscador = vi.fn(async () => Response.json({ ok: false, description: "chat not found" }, { status: 400 }));
    const erro = (await enviarMensagem(1, "x", buscador as unknown as typeof fetch).catch((e) => e)) as Error;
    expect(erro).toBeInstanceOf(TelegramErro);
    expect(String(erro.message)).toContain("chat not found");
    expect(String(erro.message)).not.toContain("TOKEN-SECRETO");
  });

  it("sem token configurado, falha com mensagem clara", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    await expect(enviarMensagem(1, "x")).rejects.toThrow("Falta TELEGRAM_BOT_TOKEN");
  });
});
