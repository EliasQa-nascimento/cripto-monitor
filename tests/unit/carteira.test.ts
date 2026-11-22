import { describe, expect, it } from "vitest";
import {
  calcularPosicoes,
  hojeEmSaoPaulo,
  lerNumero,
  mensagemErroOperacao,
  resumirCarteira,
  validarOperacao,
  type Operacao,
} from "@/lib/carteira";

let seq = 0;
function op(
  simbolo: string,
  tipo: "compra" | "venda",
  quantidade: number,
  precoUsd: number,
): Operacao {
  seq += 1;
  return { id: String(seq), simbolo, tipo, quantidade, precoUsd, data: "2026-11-01", observacao: null };
}

describe("calcularPosicoes", () => {
  it("preço médio ponderado de duas compras", () => {
    const [btc] = calcularPosicoes(
      [op("BTC", "compra", 1, 60000), op("BTC", "compra", 1, 40000)],
      new Map([["BTC", 55000]]),
      5,
    );
    expect(btc.quantidade).toBe(2);
    expect(btc.precoMedioUsd).toBe(50000);
    expect(btc.custoUsd).toBe(100000);
    expect(btc.valorAtualUsd).toBe(110000);
    expect(btc.valorAtualBrl).toBe(550000);
    expect(btc.lucroUsd).toBe(10000);
    expect(btc.lucroPct).toBeCloseTo(10);
  });

  it("venda reduz a quantidade, mantém o preço médio e registra o lucro realizado", () => {
    const [eth] = calcularPosicoes(
      [op("ETH", "compra", 2, 1000), op("ETH", "venda", 0.5, 1500)],
      new Map([["ETH", 1000]]),
      5,
    );
    expect(eth.quantidade).toBe(1.5);
    expect(eth.precoMedioUsd).toBe(1000);
    expect(eth.lucroRealizadoUsd).toBe(250); // 0,5 × (1500 − 1000)
    expect(eth.lucroUsd).toBe(0);
  });

  it("prejuízo aparece negativo", () => {
    const [sol] = calcularPosicoes([op("SOL", "compra", 10, 100)], new Map([["SOL", 70]]), 5);
    expect(sol.lucroUsd).toBe(-300);
    expect(sol.lucroPct).toBeCloseTo(-30);
  });

  it("vender tudo zera a posição sem sobra de arredondamento", () => {
    const [p] = calcularPosicoes(
      [op("AAVE", "compra", 0.1, 100), op("AAVE", "compra", 0.2, 100), op("AAVE", "venda", 0.3, 120)],
      new Map([["AAVE", 120]]),
      5,
    );
    expect(p.quantidade).toBe(0);
    expect(p.lucroPct).toBeNull();
    expect(p.lucroRealizadoUsd).toBeCloseTo(6);
  });

  it("sem cotação da moeda: valor e lucro ficam null, custo continua", () => {
    const [p] = calcularPosicoes([op("ZEC", "compra", 2, 50)], new Map(), 5);
    expect(p.custoUsd).toBe(100);
    expect(p.valorAtualUsd).toBeNull();
    expect(p.lucroUsd).toBeNull();
  });

  it("ordena: maior investimento primeiro, zeradas no fim", () => {
    const lista = calcularPosicoes(
      [
        op("SOL", "compra", 1, 100),
        op("BTC", "compra", 1, 1000),
        op("UNI", "compra", 1, 5),
        op("UNI", "venda", 1, 6),
      ],
      new Map(),
      null,
    );
    expect(lista.map((p) => p.simbolo)).toEqual(["BTC", "SOL", "UNI"]);
  });
});

describe("resumirCarteira", () => {
  it("soma custo, valor atual e lucro das posições abertas", () => {
    const posicoes = calcularPosicoes(
      [op("BTC", "compra", 1, 100), op("ETH", "compra", 1, 100), op("ETH", "venda", 1, 150)],
      new Map([
        ["BTC", 150],
        ["ETH", 999],
      ]),
      5,
    );
    const r = resumirCarteira(posicoes);
    expect(r.custoUsd).toBe(100); // ETH zerado não entra
    expect(r.valorAtualUsd).toBe(150);
    expect(r.valorAtualBrl).toBe(750);
    expect(r.lucroUsd).toBe(50);
    expect(r.lucroPct).toBeCloseTo(50);
    expect(r.lucroRealizadoUsd).toBe(50);
  });

  it("se faltar preço de alguma moeda, não inventa total", () => {
    const r = resumirCarteira(
      calcularPosicoes([op("BTC", "compra", 1, 100), op("ZEC", "compra", 1, 10)], new Map([["BTC", 100]]), 5),
    );
    expect(r.custoUsd).toBe(110);
    expect(r.valorAtualUsd).toBeNull();
    expect(r.lucroUsd).toBeNull();
  });

  it("carteira vazia", () => {
    expect(resumirCarteira([])).toEqual({
      custoUsd: 0,
      valorAtualUsd: 0,
      valorAtualBrl: 0,
      lucroUsd: 0,
      lucroPct: null,
      lucroRealizadoUsd: 0,
    });
  });
});

describe("lerNumero", () => {
  it.each([
    ["0,5", 0.5],
    ["1.234,56", 1234.56],
    ["1234.56", 1234.56],
    ["65000", 65000],
    [" 2,25 ", 2.25],
    ["US$ 100", 100],
  ])("%s → %d", (texto, esperado) => {
    expect(lerNumero(texto)).toBe(esperado);
  });

  it.each(["", "abc", "-5", "1,2,3", "1e5"])("%s não é número válido", (texto) => {
    expect(lerNumero(texto)).toBeNull();
  });
});

describe("validarOperacao", () => {
  const base = {
    simbolo: "btc",
    tipo: "compra",
    quantidade: "0,5",
    precoUsd: "60.000,00",
    data: "2026-11-20",
    observacao: "  primeira compra ",
  };
  const hoje = "2026-11-22";

  it("aceita e normaliza uma operação válida", () => {
    expect(validarOperacao(base, hoje)).toEqual({
      ok: true,
      operacao: {
        simbolo: "BTC",
        tipo: "compra",
        quantidade: 0.5,
        precoUsd: 60000,
        data: "2026-11-20",
        observacao: "primeira compra",
      },
    });
  });

  it.each([
    [{ simbolo: "DOGE" }, "Escolha uma moeda da lista."],
    [{ tipo: "troca" }, "Escolha se é compra ou venda."],
    [{ quantidade: "0" }, "Digite uma quantidade maior que zero (ex.: 0,5)."],
    [{ quantidade: "abc" }, "Digite uma quantidade maior que zero (ex.: 0,5)."],
    [{ precoUsd: "" }, "Digite o preço pago em dólar, maior que zero (ex.: 65000)."],
    [{ data: "" }, "Escolha a data da operação."],
    [{ data: "2026-11-23" }, "A data não pode ser no futuro."],
    [{ data: "2001-01-01" }, "Confira a data: está antiga demais."],
    [{ observacao: "x".repeat(501) }, "A observação pode ter no máximo 500 caracteres."],
  ])("recusa %o", (troca, erro) => {
    expect(validarOperacao({ ...base, ...troca }, hoje)).toEqual({ ok: false, erro });
  });

  it("observação vazia vira null", () => {
    const r = validarOperacao({ ...base, observacao: "   " }, hoje);
    expect(r.ok && r.operacao.observacao).toBeNull();
  });
});

describe("hojeEmSaoPaulo", () => {
  it("usa o fuso de Brasília (01h UTC ainda é o dia anterior)", () => {
    expect(hojeEmSaoPaulo(new Date("2026-11-22T01:00:00Z"))).toBe("2026-11-21");
    expect(hojeEmSaoPaulo(new Date("2026-11-22T15:00:00Z"))).toBe("2026-11-22");
  });
});

describe("mensagemErroOperacao", () => {
  it("saldo insuficiente vira frase clara", () => {
    expect(mensagemErroOperacao({ hint: "saldo_insuficiente" }, "ETH")).toBe(
      "Você não tem ETH suficiente para essa venda. Confira as compras registradas.",
    );
  });
  it("outro erro vira mensagem genérica", () => {
    expect(mensagemErroOperacao({ message: "timeout" }, "ETH")).toBe(
      "Não foi possível salvar agora. Tente de novo em instantes.",
    );
  });
});
