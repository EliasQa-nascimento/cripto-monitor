import { describe, expect, it } from "vitest";
import {
  MSG_CAMPOS,
  MSG_CREDENCIAIS,
  MSG_EMAIL_INVALIDO,
  MSG_FALHA,
  MSG_MUITAS_TENTATIVAS,
  mensagemDeErro,
  validarCampos,
} from "@/lib/login";

describe("validarCampos", () => {
  it("campos vazios pedem preenchimento", () => {
    expect(validarCampos("", "x")).toEqual({ ok: false, erro: MSG_CAMPOS });
    expect(validarCampos("a@b.com", "")).toEqual({ ok: false, erro: MSG_CAMPOS });
    expect(validarCampos("   ", "x")).toEqual({ ok: false, erro: MSG_CAMPOS });
  });

  it("e-mail sem formato válido é recusado", () => {
    expect(validarCampos("elias", "x")).toEqual({ ok: false, erro: MSG_EMAIL_INVALIDO });
    expect(validarCampos("elias@gmail", "x")).toEqual({ ok: false, erro: MSG_EMAIL_INVALIDO });
  });

  it("limpa espaços e deixa o e-mail em minúsculas", () => {
    expect(validarCampos("  Elias@Gmail.COM ", "senha")).toEqual({
      ok: true,
      email: "elias@gmail.com",
    });
  });
});

describe("mensagemDeErro", () => {
  it("credencial errada não revela se o e-mail existe", () => {
    expect(mensagemDeErro({ status: 400, code: "invalid_credentials" })).toBe(MSG_CREDENCIAIS);
  });

  it("excesso de tentativas pede para esperar", () => {
    expect(mensagemDeErro({ status: 429 })).toBe(MSG_MUITAS_TENTATIVAS);
  });

  it("qualquer outro erro vira mensagem genérica", () => {
    expect(mensagemDeErro({ status: 500 })).toBe(MSG_FALHA);
    expect(mensagemDeErro(null)).toBe(MSG_FALHA);
  });
});
