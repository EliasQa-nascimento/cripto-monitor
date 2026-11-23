import { describe, expect, it } from "vitest";
import {
  buscarHistorico24h,
  interpretarKlines,
  MOEDAS_COM_HISTORICO,
  serieDaCarteira,
  urlKlines,
} from "@/lib/historico";

/** Kline da Binance: [abertura(ms), open, high, low, close, ...] com números em texto. */
const kline = (fechamento: number) => [0, "1", "1", "1", String(fechamento), "0"];

describe("interpretarKlines", () => {
  it("pega o preço de fechamento de cada hora", () => {
    expect(interpretarKlines([kline(10), kline(11), kline(12.5)])).toEqual([10, 11, 12.5]);
  });

  it("resposta inválida ou curta gera erro", () => {
    expect(() => interpretarKlines({})).toThrow();
    expect(() => interpretarKlines([kline(10)])).toThrow();
    expect(() => interpretarKlines([["x"], ["y"]])).toThrow();
  });
});

describe("urlKlines", () => {
  it("pede 25 velas de 1h na data-api da Binance", () => {
    expect(urlKlines("BTCUSDT")).toBe(
      "https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=25",
    );
  });
});

describe("MOEDAS_COM_HISTORICO", () => {
  it("deixa de fora o USDT (par em reais)", () => {
    expect(MOEDAS_COM_HISTORICO.some((m) => m.simbolo === "USDT")).toBe(false);
    expect(MOEDAS_COM_HISTORICO.some((m) => m.simbolo === "BTC")).toBe(true);
  });
});

describe("buscarHistorico24h", () => {
  it("devolve o histórico de quem respondeu e ignora quem falhou", async () => {
    const buscador = (async (url: string) => {
      if (url.includes("ETHUSDT")) return new Response("erro", { status: 500 });
      return new Response(JSON.stringify([kline(1), kline(2)]));
    }) as unknown as typeof fetch;
    const h = await buscarHistorico24h(["BTC", "ETH"], buscador);
    expect(h).toEqual({ BTC: [1, 2] });
  });

  it("sem internet devolve vazio (os mini gráficos somem, a tela não quebra)", async () => {
    const semRede = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await buscarHistorico24h(["BTC"], semRede)).toEqual({});
  });
});

describe("serieDaCarteira", () => {
  it("soma quantidade × preço de cada hora", () => {
    const serie = serieDaCarteira(
      [
        { simbolo: "BTC", quantidade: 2, precoAtualUsd: 12 },
        { simbolo: "ETH", quantidade: 10, precoAtualUsd: 3 },
      ],
      { BTC: [10, 11, 12], ETH: [1, 2, 3] },
    );
    expect(serie).toEqual([30, 42, 54]);
  });

  it("moeda sem histórico (USDT) entra com o preço atual fixo", () => {
    const serie = serieDaCarteira(
      [
        { simbolo: "BTC", quantidade: 1, precoAtualUsd: 12 },
        { simbolo: "USDT", quantidade: 100, precoAtualUsd: 1 },
      ],
      { BTC: [10, 12] },
    );
    expect(serie).toEqual([110, 112]);
  });

  it("históricos de tamanhos diferentes: alinha pela hora mais recente", () => {
    const serie = serieDaCarteira(
      [
        { simbolo: "BTC", quantidade: 1, precoAtualUsd: 3 },
        { simbolo: "ETH", quantidade: 1, precoAtualUsd: 30 },
      ],
      { BTC: [1, 2, 3], ETH: [20, 30] },
    );
    expect(serie).toEqual([22, 33]);
  });

  it("ignora posições zeradas e devolve null sem nenhum histórico", () => {
    expect(serieDaCarteira([{ simbolo: "BTC", quantidade: 0, precoAtualUsd: 1 }], { BTC: [1, 2] })).toBeNull();
    expect(serieDaCarteira([{ simbolo: "USDT", quantidade: 5, precoAtualUsd: 1 }], {})).toBeNull();
  });
});
