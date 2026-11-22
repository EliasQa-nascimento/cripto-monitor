import { describe, expect, it } from "vitest";
import type { Cotacao } from "@/lib/cotacoes";
import { lerJanela, ordenarRanking } from "@/lib/ranking";

function cot(simbolo: string, variacao4h: number | null, variacao24h: number | null): Cotacao {
  return {
    simbolo,
    nome: simbolo,
    precoUsd: 1,
    precoBrl: 5,
    variacao4h,
    variacao24h,
    volume24hUsd: null,
  };
}

const simbolos = (lista: Cotacao[]) => lista.map((c) => c.simbolo);

describe("ordenarRanking", () => {
  const lista = [cot("BTC", 1, -2), cot("ETH", 3, 5), cot("SOL", -4, 0.5), cot("XRP", 0, 10)];

  it("ordena pela variação de 4h, maior alta primeiro", () => {
    expect(simbolos(ordenarRanking(lista, "4h"))).toEqual(["ETH", "BTC", "XRP", "SOL"]);
  });

  it("ordena pela variação de 24h, maior alta primeiro", () => {
    expect(simbolos(ordenarRanking(lista, "24h"))).toEqual(["XRP", "ETH", "SOL", "BTC"]);
  });

  it("só negativos: a menor queda vem primeiro", () => {
    const negativos = [cot("A", -5, null), cot("B", -0.1, null), cot("C", -2, null)];
    expect(simbolos(ordenarRanking(negativos, "4h"))).toEqual(["B", "C", "A"]);
  });

  it("empate desempata pelo símbolo em ordem alfabética", () => {
    const empate = [cot("SOL", 2, 0), cot("ADA", 2, 0), cot("BTC", 2, 0)];
    expect(simbolos(ordenarRanking(empate, "4h"))).toEqual(["ADA", "BTC", "SOL"]);
  });

  it("moeda sem dado (null) vai para o fim, mesmo abaixo de quedas", () => {
    const comNull = [cot("ZZZ", null, 1), cot("BTC", -9, 1), cot("AAA", null, 1), cot("ETH", 4, 1)];
    expect(simbolos(ordenarRanking(comNull, "4h"))).toEqual(["ETH", "BTC", "AAA", "ZZZ"]);
  });

  it("não altera a lista original", () => {
    const copia = simbolos([...lista]);
    ordenarRanking(lista, "24h");
    expect(simbolos(lista)).toEqual(copia);
  });
});

describe("lerJanela", () => {
  it("aceita 4h e 24h", () => {
    expect(lerJanela("4h")).toBe("4h");
    expect(lerJanela("24h")).toBe("24h");
  });

  it("valor ausente ou estranho vira 4h", () => {
    expect(lerJanela(null)).toBe("4h");
    expect(lerJanela(undefined)).toBe("4h");
    expect(lerJanela("7d")).toBe("4h");
  });
});
