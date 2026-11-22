import { beforeEach, describe, expect, it, vi } from "vitest";
import { interpretarTickers, urlTickers, variacaoPercentual } from "@/lib/binance";
import { interpretarCambio } from "@/lib/cambio";
import { buscarCotacoes, montarCotacoes } from "@/lib/cotacoes";
import { _limparMemoriaCotacoes, obterCotacoes } from "@/lib/obter-cotacoes";
import { MOEDAS } from "@/lib/moedas";

// Respostas copiadas do formato real da Binance (type=MINI) e da AwesomeAPI.
const t = (symbol: string, open: number, last: number, quoteVolume = 1000) => ({
  symbol,
  openPrice: String(open),
  highPrice: "0",
  lowPrice: "0",
  lastPrice: String(last),
  volume: "0",
  quoteVolume: String(quoteVolume),
});

const RESP_4H = [t("BTCUSDT", 100_000, 102_000), t("ETHUSDT", 4000, 3900), t("USDTBRL", 5.5, 5.5)];
const RESP_24H = [
  t("BTCUSDT", 95_000, 102_000, 2_000_000),
  t("ETHUSDT", 4100, 3900),
  t("USDTBRL", 5.4, 5.5, 11_000),
];
const RESP_CAMBIO = { USDBRL: { bid: "5.0000" } };

function buscadorSimulado(opcoes: { cambioFalha?: boolean; binanceFalha?: boolean } = {}) {
  return vi.fn(async (url: string | URL | Request) => {
    const u = String(url);
    const json = (dados: unknown, status = 200) =>
      new Response(JSON.stringify(dados), { status, headers: { "content-type": "application/json" } });
    if (u.includes("awesomeapi")) return opcoes.cambioFalha ? json({}, 500) : json(RESP_CAMBIO);
    if (opcoes.binanceFalha) return json({ msg: "erro" }, 451);
    if (u.includes("/ticker/24hr")) return json(RESP_24H);
    if (u.includes("windowSize=4h")) return json(RESP_4H);
    throw new Error(`URL inesperada: ${u}`);
  }) as unknown as typeof fetch;
}

const SO_TRES = MOEDAS.filter((m) => ["BTC", "ETH", "USDT"].includes(m.simbolo));

describe("binance", () => {
  it("monta a URL com todos os pares numa chamada só", () => {
    const url = urlTickers(["BTCUSDT", "ETHUSDT"], "4h");
    expect(url).toContain("data-api.binance.vision");
    expect(url).toContain("windowSize=4h");
    expect(decodeURIComponent(url)).toContain('["BTCUSDT","ETHUSDT"]');
    expect(urlTickers(["BTCUSDT"], "24h")).toContain("/ticker/24hr");
  });

  it("converte números em texto e ignora itens quebrados", () => {
    const mapa = interpretarTickers([t("BTCUSDT", 1, 2), { symbol: "X", openPrice: "abc", lastPrice: "1" }]);
    expect(mapa.get("BTCUSDT")).toEqual({ par: "BTCUSDT", abertura: 1, ultimo: 2, volumeCotacao: 1000 });
    expect(mapa.has("X")).toBe(false);
  });

  it("recusa resposta que não é lista", () => {
    expect(() => interpretarTickers({ code: -1121 })).toThrow(/inesperada/);
  });

  it("calcula variação percentual", () => {
    expect(variacaoPercentual(100, 110)).toBeCloseTo(10);
    expect(variacaoPercentual(100, 90)).toBeCloseTo(-10);
    expect(variacaoPercentual(0, 5)).toBeNull();
  });
});

describe("câmbio", () => {
  it("lê o bid da AwesomeAPI", () => {
    expect(interpretarCambio(RESP_CAMBIO)).toBe(5);
  });
  it("recusa resposta sem valor", () => {
    expect(() => interpretarCambio({})).toThrow();
  });
});

describe("montarCotacoes", () => {
  it("converte USD → BRL e calcula 4h e 24h", () => {
    const { cotacoes } = montarCotacoes(
      SO_TRES,
      interpretarTickers(RESP_4H),
      interpretarTickers(RESP_24H),
      5,
    );
    const btc = cotacoes.find((c) => c.simbolo === "BTC")!;
    expect(btc.precoUsd).toBe(102_000);
    expect(btc.precoBrl).toBe(510_000);
    expect(btc.variacao4h).toBeCloseTo(2);
    expect(btc.variacao24h).toBeCloseTo(7.368, 2);
    expect(btc.volume24hUsd).toBe(2_000_000);
  });

  it("USDT (par em reais) usa o preço em BRL e divide pelo câmbio para o USD", () => {
    const { cotacoes } = montarCotacoes(SO_TRES, interpretarTickers(RESP_4H), interpretarTickers(RESP_24H), 5);
    const usdt = cotacoes.find((c) => c.simbolo === "USDT")!;
    expect(usdt.precoBrl).toBe(5.5);
    expect(usdt.precoUsd).toBeCloseTo(1.1);
    expect(usdt.volume24hUsd).toBeCloseTo(2200);
  });

  it("lista as moedas que a Binance não devolveu", () => {
    const { cotacoes, faltando } = montarCotacoes(MOEDAS, interpretarTickers(RESP_4H), interpretarTickers(RESP_24H), 5);
    expect(cotacoes).toHaveLength(3);
    expect(faltando).toContain("SOL");
    expect(faltando).not.toContain("BTC");
  });
});

describe("buscarCotacoes", () => {
  it("busca 4h, 24h e câmbio e junta tudo", async () => {
    const r = await buscarCotacoes(buscadorSimulado(), SO_TRES);
    expect(r.cambio).toEqual({ usdBrl: 5, origem: "awesomeapi" });
    expect(r.cotacoes).toHaveLength(3);
  });

  it("se a AwesomeAPI cair, usa o USDT/BRL da Binance como câmbio", async () => {
    const r = await buscarCotacoes(buscadorSimulado({ cambioFalha: true }), SO_TRES);
    expect(r.cambio).toEqual({ usdBrl: 5.5, origem: "binance-usdtbrl" });
  });

  it("se a Binance cair, dá erro", async () => {
    await expect(buscarCotacoes(buscadorSimulado({ binanceFalha: true }), SO_TRES)).rejects.toThrow(/451/);
  });
});

describe("obterCotacoes (F1: API fora do ar)", () => {
  beforeEach(() => _limparMemoriaCotacoes());

  it("sem nenhum dado salvo, devolve erro", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await obterCotacoes(buscadorSimulado({ binanceFalha: true }));
    expect(r.tipo).toBe("erro");
  });

  it("com dado salvo, devolve os últimos dados marcados como desatualizados", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ok = await obterCotacoes(buscadorSimulado());
    expect(ok.tipo).toBe("ok");
    const falha = await obterCotacoes(buscadorSimulado({ binanceFalha: true }));
    expect(falha.tipo).toBe("desatualizado");
    if (falha.tipo === "desatualizado" && ok.tipo === "ok") {
      expect(falha.dados.atualizadoEm).toBe(ok.dados.atualizadoEm);
    }
  });
});
