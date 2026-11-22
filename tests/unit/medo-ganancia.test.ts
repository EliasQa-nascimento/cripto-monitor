import { describe, expect, it } from "vitest";
import {
  buscarMedoGanancia,
  faixaPorValor,
  interpretarMedoGanancia,
  MEDO_GANANCIA_URL,
} from "@/lib/medo-ganancia";

const resposta = (data: unknown) => ({ name: "Fear and Greed Index", data, metadata: { error: null } });

describe("interpretarMedoGanancia", () => {
  it("lê o valor de hoje, o de ontem e traduz a classificação", () => {
    const r = interpretarMedoGanancia(
      resposta([
        { value: "11", value_classification: "Extreme Fear" },
        { value: "12", value_classification: "Extreme Fear" },
      ]),
    );
    expect(r).toEqual({ valor: 11, ontem: 12, faixa: "medo-extremo", rotulo: "Medo extremo" });
  });

  it("traduz todas as classificações da API", () => {
    const rotulo = (c: string) =>
      interpretarMedoGanancia(resposta([{ value: "50", value_classification: c }])).rotulo;
    expect(rotulo("Fear")).toBe("Medo");
    expect(rotulo("Neutral")).toBe("Neutro");
    expect(rotulo("Greed")).toBe("Ganância");
    expect(rotulo("Extreme Greed")).toBe("Ganância extrema");
  });

  it("texto desconhecido: usa a faixa pelo número", () => {
    const r = interpretarMedoGanancia(resposta([{ value: "80", value_classification: "???" }]));
    expect(r.faixa).toBe("ganancia-extrema");
  });

  it("sem dia anterior: ontem fica null", () => {
    expect(interpretarMedoGanancia(resposta([{ value: "40" }])).ontem).toBeNull();
  });

  it("resposta inválida gera erro", () => {
    expect(() => interpretarMedoGanancia({})).toThrow();
    expect(() => interpretarMedoGanancia(resposta([{ value: "abc" }]))).toThrow();
    expect(() => interpretarMedoGanancia(resposta([{ value: "150" }]))).toThrow();
    expect(() => interpretarMedoGanancia(resposta([{ value: "" }]))).toThrow();
  });
});

describe("faixaPorValor", () => {
  it("respeita os limites da alternative.me", () => {
    expect(faixaPorValor(0)).toBe("medo-extremo");
    expect(faixaPorValor(24)).toBe("medo-extremo");
    expect(faixaPorValor(25)).toBe("medo");
    expect(faixaPorValor(46)).toBe("medo");
    expect(faixaPorValor(47)).toBe("neutro");
    expect(faixaPorValor(54)).toBe("neutro");
    expect(faixaPorValor(55)).toBe("ganancia");
    expect(faixaPorValor(75)).toBe("ganancia");
    expect(faixaPorValor(76)).toBe("ganancia-extrema");
    expect(faixaPorValor(100)).toBe("ganancia-extrema");
  });
});

describe("buscarMedoGanancia", () => {
  it("chama a URL certa e devolve o índice", async () => {
    let chamada = "";
    const buscador = (async (url: string) => {
      chamada = url;
      return new Response(JSON.stringify(resposta([{ value: "60", value_classification: "Greed" }])));
    }) as unknown as typeof fetch;
    const r = await buscarMedoGanancia(buscador);
    expect(chamada).toBe(MEDO_GANANCIA_URL);
    expect(r?.rotulo).toBe("Ganância");
  });

  it("devolve null quando a API falha (o medidor some, a tela não quebra)", async () => {
    const erroHttp = (async () => new Response("x", { status: 500 })) as unknown as typeof fetch;
    const semRede = (async () => {
      throw new Error("sem internet");
    }) as unknown as typeof fetch;
    const lixo = (async () => new Response("{}")) as unknown as typeof fetch;
    expect(await buscarMedoGanancia(erroHttp)).toBeNull();
    expect(await buscarMedoGanancia(semRede)).toBeNull();
    expect(await buscarMedoGanancia(lixo)).toBeNull();
  });
});
