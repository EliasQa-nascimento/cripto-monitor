import { describe, expect, it } from "vitest";
import { MOEDAS, buscarMoeda } from "@/lib/moedas";

describe("lista de moedas", () => {
  it("não tem símbolos nem pares repetidos (o AVAX duplicado do Carlos não volta)", () => {
    const simbolos = MOEDAS.map((m) => m.simbolo);
    const pares = MOEDAS.map((m) => m.par);
    expect(new Set(simbolos).size).toBe(simbolos.length);
    expect(new Set(pares).size).toBe(pares.length);
  });

  it("todo par termina na moeda de cotação declarada", () => {
    for (const m of MOEDAS) {
      expect(m.par.endsWith(m.cotacao)).toBe(true);
      expect(m.par.startsWith(m.simbolo)).toBe(true);
    }
  });

  it("encontra moeda ignorando maiúsculas/minúsculas", () => {
    expect(buscarMoeda("btc")?.par).toBe("BTCUSDT");
    expect(buscarMoeda("XYZ")).toBeUndefined();
  });
});
