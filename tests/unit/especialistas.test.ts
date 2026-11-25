import { describe, expect, it } from "vitest";
import {
  detectarPlataforma,
  normalizarUrl,
  validarAnotacao,
  validarEspecialista,
  variacaoDesdeAnotacao,
} from "@/lib/especialistas";

describe("variacaoDesdeAnotacao (item 8)", () => {
  it("calcula a alta e a queda desde a anotação", () => {
    expect(variacaoDesdeAnotacao(100, 112)).toBeCloseTo(12);
    expect(variacaoDesdeAnotacao(80, 60)).toBeCloseTo(-25);
    expect(variacaoDesdeAnotacao(50, 50)).toBe(0);
  });

  it("devolve null quando falta preço ou o preço da hora é inválido", () => {
    expect(variacaoDesdeAnotacao(null, 100)).toBeNull();
    expect(variacaoDesdeAnotacao(100, null)).toBeNull();
    expect(variacaoDesdeAnotacao(100, undefined)).toBeNull();
    expect(variacaoDesdeAnotacao(0, 100)).toBeNull();
    expect(variacaoDesdeAnotacao(100, Number.NaN)).toBeNull();
  });
});

describe("detectarPlataforma", () => {
  it.each([
    ["https://www.instagram.com/fulano", "instagram"],
    ["https://instagram.com/fulano/", "instagram"],
    ["https://m.youtube.com/@canal", "youtube"],
    ["https://youtu.be/abc", "youtube"],
    ["https://x.com/fulano", "x"],
    ["https://twitter.com/fulano", "x"],
    ["https://www.tiktok.com/@fulano", "tiktok"],
    ["https://blogdofulano.com.br", "site"],
    ["nada", "outro"],
  ])("%s → %s", (url, esperado) => {
    expect(detectarPlataforma(url)).toBe(esperado);
  });

  it("não se engana com domínio parecido", () => {
    expect(detectarPlataforma("https://instagram.com.golpe.site/x")).toBe("site");
  });
});

describe("normalizarUrl", () => {
  it("completa com https://", () => {
    expect(normalizarUrl("instagram.com/fulano")).toBe("https://instagram.com/fulano");
  });
  it.each(["", "http://instagram.com/x", "javascript:alert(1)", "ftp://a.com", "https://semponto"])(
    "recusa %s",
    (t) => {
      expect(normalizarUrl(t)).toBeNull();
    },
  );
});

describe("validarEspecialista", () => {
  const base = { nome: " Fulano ", plataforma: "auto", url: "instagram.com/fulano", moedas: ["sol", "BTC", "SOL"], observacao: "" };

  it("aceita, detecta a rede e limpa as moedas", () => {
    expect(validarEspecialista(base)).toEqual({
      ok: true,
      especialista: {
        nome: "Fulano",
        plataforma: "instagram",
        url: "https://instagram.com/fulano",
        moedas: ["SOL", "BTC"],
        observacao: null,
      },
    });
  });

  it("respeita a rede escolhida à mão", () => {
    const r = validarEspecialista({ ...base, plataforma: "outro" });
    expect(r.ok && r.especialista.plataforma).toBe("outro");
  });

  it.each([
    [{ nome: "  " }, "Digite o nome do especialista."],
    [{ nome: "x".repeat(101) }, "O nome pode ter no máximo 100 caracteres."],
    [{ url: "http://instagram.com/x" }, "Cole o link do perfil, começando com https:// (ex.: https://instagram.com/fulano)."],
    [{ plataforma: "orkut" }, "Escolha a rede social."],
    [{ moedas: ["DOGE"] }, "Só moedas da lista."],
    [{ observacao: "x".repeat(501) }, "A observação pode ter no máximo 500 caracteres."],
  ])("recusa %o", (troca, erro) => {
    expect(validarEspecialista({ ...base, ...troca })).toEqual({ ok: false, erro });
  });
});

describe("validarAnotacao", () => {
  const id = "123e4567-e89b-42d3-a456-426614174000";

  it("aceita com e sem especialista", () => {
    expect(validarAnotacao({ simbolo: "sol", texto: " Vai subir ", especialistaId: id, compartilhada: true })).toEqual({
      ok: true,
      anotacao: { simbolo: "SOL", texto: "Vai subir", especialistaId: id, compartilhada: true },
    });
    const r = validarAnotacao({ simbolo: "BTC", texto: "x", especialistaId: "", compartilhada: false });
    expect(r.ok && r.anotacao.especialistaId).toBeNull();
  });

  it.each([
    [{ simbolo: "DOGE" }, "Escolha uma moeda da lista."],
    [{ texto: "   " }, "Escreva a anotação."],
    [{ texto: "x".repeat(2001) }, "A anotação pode ter no máximo 2000 caracteres."],
    [{ especialistaId: "1 or 1=1" }, "Especialista inválido."],
  ])("recusa %o", (troca, erro) => {
    expect(
      validarAnotacao({ simbolo: "BTC", texto: "ok", especialistaId: "", compartilhada: false, ...troca }),
    ).toEqual({ ok: false, erro });
  });
});
