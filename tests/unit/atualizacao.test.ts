import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ResultadoCotacoes } from "@/lib/cotacoes";
import { deLinhas, paraLinhas } from "@/lib/cotacoes-reserva";
import { autorizadoCron } from "@/lib/cron";
import { _limparMemoriaCotacoes, obterCotacoes } from "@/lib/obter-cotacoes";
import { decidirRedirecionamento } from "@/lib/rotas";

const SEGREDO = "um-segredo-bem-comprido-123";

describe("autorizadoCron", () => {
  it("aceita o Bearer certo", () => {
    expect(autorizadoCron(`Bearer ${SEGREDO}`, SEGREDO)).toBe(true);
  });
  it.each([
    ["sem cabeçalho", null, SEGREDO],
    ["senha errada", "Bearer outro-segredo-qualquer-1", SEGREDO],
    ["sem o Bearer", SEGREDO, SEGREDO],
    ["segredo não configurado", `Bearer ${SEGREDO}`, undefined],
    ["segredo curto demais", "Bearer abc", "abc"],
  ])("recusa: %s", (_nome, cabecalho, segredo) => {
    expect(autorizadoCron(cabecalho, segredo)).toBe(false);
  });
});

describe("proxy x cron", () => {
  it("o cron não é mandado para o login (tem senha própria)", () => {
    expect(decidirRedirecionamento("/api/cron", "", false)).toBeNull();
  });
  it("outras rotas de API continuam exigindo login", () => {
    expect(decidirRedirecionamento("/api/outra", "", false)).toBe("/login?proximo=%2Fapi%2Foutra");
    expect(decidirRedirecionamento("/api/cronx", "", false)).toBe("/login?proximo=%2Fapi%2Fcronx");
    // A rota dos alertas de 15 min fica sob /api/cron/ e tem a mesma proteção própria.
    expect(decidirRedirecionamento("/api/cron/alertas", "", false)).toBeNull();
  });
});

const DADOS: ResultadoCotacoes = {
  cotacoes: [
    { simbolo: "BTC", nome: "Bitcoin", precoUsd: 60000.5, precoBrl: 300002.5, variacao4h: 1.234567, variacao24h: -2.5, volume24hUsd: 123.456 },
    { simbolo: "ETH", nome: "Ethereum", precoUsd: 1700, precoBrl: 8500, variacao4h: null, variacao24h: null, volume24hUsd: null },
  ],
  cambio: { usdBrl: 5, origem: "awesomeapi" },
  faltando: [],
  atualizadoEm: "2026-11-22T12:00:00.000Z",
};

describe("cotacoes-reserva", () => {
  it("paraLinhas arredonda no formato das colunas", () => {
    const [btc, eth] = paraLinhas(DADOS);
    expect(btc).toEqual({
      simbolo: "BTC",
      preco_usd: 60000.5,
      preco_brl: 300002.5,
      variacao_4h: 1.2346,
      variacao_24h: -2.5,
      volume_24h_usd: 123.46,
      cambio_usd_brl: 5,
    });
    expect(eth.variacao_4h).toBeNull();
  });

  it("deLinhas monta de volta, na ordem da lista, com números vindos como texto", () => {
    const linhas = [
      { ...paraLinhas(DADOS)[1], preco_usd: "1700", atualizado_em: "2026-11-22T12:05:00Z" },
      { ...paraLinhas(DADOS)[0], atualizado_em: "2026-11-22T12:00:00Z" },
    ];
    const r = deLinhas(linhas)!;
    expect(r.cotacoes.map((c) => c.simbolo)).toEqual(["BTC", "ETH"]);
    expect(r.cotacoes[1].precoUsd).toBe(1700);
    expect(r.cambio).toEqual({ usdBrl: 5, origem: "banco" });
    expect(r.atualizadoEm).toBe("2026-11-22T12:00:00.000Z"); // a mais antiga
    expect(r.faltando).toContain("SOL");
  });

  it("deLinhas ignora moeda que saiu da lista e devolve null se não sobra nada", () => {
    expect(deLinhas([])).toBeNull();
    expect(
      deLinhas([{ ...paraLinhas(DADOS)[0], simbolo: "DOGE", atualizado_em: "2026-11-22T12:00:00Z" }]),
    ).toBeNull();
  });
});

describe("obterCotacoes com reserva no banco (F1)", () => {
  beforeEach(() => _limparMemoriaCotacoes());

  const falha = (async () => new Response("{}", { status: 451 })) as unknown as typeof fetch;

  it("servidor reiniciado + API fora: usa a reserva do banco como desatualizado", async () => {
    const r = await obterCotacoes(falha, { carregar: async () => DADOS });
    expect(r.tipo).toBe("desatualizado");
    if (r.tipo === "desatualizado") expect(r.dados.atualizadoEm).toBe(DADOS.atualizadoEm);
  });

  it("reserva vazia ou quebrada: erro (não inventa dados)", async () => {
    expect((await obterCotacoes(falha, { carregar: async () => null })).tipo).toBe("erro");
    const quebrada = { carregar: async () => Promise.reject(new Error("banco fora")) };
    expect((await obterCotacoes(falha, quebrada)).tipo).toBe("erro");
  });

  it("quando a busca dá certo, entrega os dados para salvar", async () => {
    const salvar = vi.fn();
    const ok = (async (url: string) => {
      const u = String(url);
      if (u.includes("awesomeapi")) return Response.json({ USDBRL: { bid: "5" } });
      return Response.json([
        { symbol: "BTCUSDT", openPrice: "1", highPrice: "0", lowPrice: "0", lastPrice: "2", volume: "0", quoteVolume: "1" },
      ]);
    }) as unknown as typeof fetch;
    const r = await obterCotacoes(ok, { salvar });
    expect(r.tipo).toBe("ok");
    expect(salvar).toHaveBeenCalledOnce();
  });
});
