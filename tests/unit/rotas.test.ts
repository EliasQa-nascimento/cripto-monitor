import { describe, expect, it } from "vitest";
import { decidirRedirecionamento, destinoSeguro } from "@/lib/rotas";

describe("decidirRedirecionamento", () => {
  it("sem login na página inicial vai para /login", () => {
    expect(decidirRedirecionamento("/", "", false)).toBe("/login");
  });

  it("sem login em outra página vai para /login lembrando o destino", () => {
    expect(decidirRedirecionamento("/carteira", "?x=1", false)).toBe(
      "/login?proximo=%2Fcarteira%3Fx%3D1",
    );
  });

  it("sem login na tela de login fica onde está", () => {
    expect(decidirRedirecionamento("/login", "", false)).toBeNull();
  });

  it("logado na tela de login vai para a inicial", () => {
    expect(decidirRedirecionamento("/login", "", true)).toBe("/");
  });

  it("logado em página fechada fica onde está", () => {
    expect(decidirRedirecionamento("/", "?janela=24h", true)).toBeNull();
    expect(decidirRedirecionamento("/carteira", "", true)).toBeNull();
  });

  it("caminho parecido com /login não é tratado como público", () => {
    expect(decidirRedirecionamento("/loginx", "", false)).toBe("/login?proximo=%2Floginx");
  });
});

describe("destinoSeguro", () => {
  it("aceita caminho interno, com busca", () => {
    expect(destinoSeguro("/carteira")).toBe("/carteira");
    expect(destinoSeguro("/?janela=24h")).toBe("/?janela=24h");
  });

  it("bloqueia site de fora e truques de barra", () => {
    expect(destinoSeguro("https://golpe.com")).toBe("/");
    expect(destinoSeguro("//golpe.com")).toBe("/");
    expect(destinoSeguro("/\\golpe.com")).toBe("/");
  });

  it("vazio ou voltar para o próprio login vira a inicial", () => {
    expect(destinoSeguro(null)).toBe("/");
    expect(destinoSeguro("")).toBe("/");
    expect(destinoSeguro("/login")).toBe("/");
    expect(destinoSeguro("/login?proximo=/x")).toBe("/");
  });
});
