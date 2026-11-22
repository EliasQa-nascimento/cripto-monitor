import { describe, expect, it } from "vitest";
import {
  MSG_SENHA_CAMPOS,
  MSG_SENHA_CURTA,
  MSG_SENHA_DIFERENTES,
  MSG_SENHA_FALHA,
  MSG_SENHA_FRACA,
  MSG_SENHA_IGUAL,
  mensagemErroNovaSenha,
  validarTrocaDeSenha,
} from "@/lib/senha";

describe("validarTrocaDeSenha", () => {
  it("campos vazios pedem preenchimento", () => {
    expect(validarTrocaDeSenha("", "nova1234", "nova1234")).toEqual({ ok: false, erro: MSG_SENHA_CAMPOS });
    expect(validarTrocaDeSenha("velha123", "", "")).toEqual({ ok: false, erro: MSG_SENHA_CAMPOS });
  });

  it("nova senha curta é recusada", () => {
    expect(validarTrocaDeSenha("velha123", "ab12", "ab12")).toEqual({ ok: false, erro: MSG_SENHA_CURTA });
  });

  it("nova senha só com letras ou só com números é recusada", () => {
    expect(validarTrocaDeSenha("velha123", "abcdefgh", "abcdefgh")).toEqual({ ok: false, erro: MSG_SENHA_FRACA });
    expect(validarTrocaDeSenha("velha123", "12345678", "12345678")).toEqual({ ok: false, erro: MSG_SENHA_FRACA });
  });

  it("confirmação diferente é recusada", () => {
    expect(validarTrocaDeSenha("velha123", "nova12345", "nova12346")).toEqual({
      ok: false,
      erro: MSG_SENHA_DIFERENTES,
    });
  });

  it("nova igual à atual é recusada", () => {
    expect(validarTrocaDeSenha("mesma123", "mesma123", "mesma123")).toEqual({ ok: false, erro: MSG_SENHA_IGUAL });
  });

  it("aceita senha com letras (inclusive acentuadas) e números", () => {
    expect(validarTrocaDeSenha("velha123", "Cripto2026", "Cripto2026")).toEqual({ ok: true });
    expect(validarTrocaDeSenha("velha123", "ação12345", "ação12345")).toEqual({ ok: true });
  });
});

describe("mensagemErroNovaSenha", () => {
  it("traduz os erros conhecidos do Supabase", () => {
    expect(mensagemErroNovaSenha({ code: "same_password" })).toBe(MSG_SENHA_IGUAL);
    expect(mensagemErroNovaSenha({ code: "weak_password" })).toBe(MSG_SENHA_FRACA);
    expect(mensagemErroNovaSenha({ status: 429 })).toMatch(/Muitas tentativas/);
  });

  it("qualquer outro erro vira mensagem genérica", () => {
    expect(mensagemErroNovaSenha({ status: 500 })).toBe(MSG_SENHA_FALHA);
    expect(mensagemErroNovaSenha(null)).toBe(MSG_SENHA_FALHA);
  });
});
