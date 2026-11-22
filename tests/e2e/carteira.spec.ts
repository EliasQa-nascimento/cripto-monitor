import { expect, test, type Page } from "@playwright/test";
import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Começa logado (login.setup.ts). Grava no Supabase de verdade: toda operação de teste
// leva uma MARCA na observação e é apagada no fim, mesmo se o teste falhar.
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

/** Moeda diferente por projeto, para desktop e celular rodarem em paralelo sem se atrapalhar. */
const MOEDA_POR_PROJETO: Record<string, string> = { desktop: "UNI", celular: "AAVE" };

let marca = "";
let moeda = "";

test.beforeEach(async ({}, info) => {
  moeda = MOEDA_POR_PROJETO[info.project.name] ?? "UNI";
  marca = `e2e-${info.project.name}-${Date.now()}`;
});

const linhasDeTeste = (page: Page) => page.locator(`[data-testid="operacao"][data-observacao="${marca}"]`);

async function apagarOperacoesDeTeste(page: Page) {
  page.on("dialog", (d) => d.accept());
  // Apaga vendas antes de compras (o banco não deixa o saldo ficar negativo).
  for (const tipo of ["venda", "compra"]) {
    const linhas = linhasDeTeste(page).filter({ hasText: tipo });
    while ((await linhas.count()) > 0) {
      const antes = await linhas.count();
      await linhas.first().getByRole("button", { name: /^Excluir/ }).click();
      await expect(linhas).toHaveCount(antes - 1);
    }
  }
}

test.afterEach(async ({ page }) => {
  await page.goto("/carteira");
  await apagarOperacoesDeTeste(page);
});

async function preencher(page: Page, tipo: "Compra" | "Venda", quantidade: string, preco: string) {
  await page.getByRole("radio", { name: tipo }).check();
  await page.getByLabel("Moeda", { exact: true }).selectOption(moeda);
  await page.getByLabel("Quantidade").fill(quantidade);
  await page.getByLabel("Preço por moeda (US$)").fill(preco);
  await page.getByLabel("Observação (opcional)").fill(marca);
  await page.getByRole("button", { name: "Salvar operação" }).click();
}

test("menu leva do painel para a carteira", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Carteira" }).click();
  await expect(page).toHaveURL(/\/carteira$/);
  await expect(page.getByRole("link", { name: "Carteira" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Registrar operação" })).toBeVisible();
});

test("campos inválidos mostram aviso e nada é salvo (F4)", async ({ page }) => {
  await page.goto("/carteira");
  await page.getByLabel("Quantidade").fill("");
  await page.getByLabel("Observação (opcional)").fill(marca);
  await page.getByRole("button", { name: "Salvar operação" }).click();
  await expect(page.locator("#erro-operacao")).toHaveText("Digite uma quantidade maior que zero (ex.: 0,5).");
  await expect(linhasDeTeste(page)).toHaveCount(0);
});

test("registra compra, recusa venda sem saldo e exclui com confirmação (F4)", async ({ page }) => {
  await page.goto("/carteira");

  // Compra: aparece na lista e no resumo por moeda.
  await preencher(page, "Compra", "2", "1,50");
  await expect(page.locator("#sucesso-operacao")).toContainText(`Compra de ${moeda} registrada.`);
  await expect(linhasDeTeste(page)).toHaveCount(1);
  await expect(linhasDeTeste(page)).toContainText("2 × US$ 1,50");
  await expect(page.locator(`[data-testid="posicao"][data-simbolo="${moeda}"]`)).toBeVisible();

  // Venda maior do que o saldo: o banco recusa e nada é salvo.
  await preencher(page, "Venda", "999999999", "1");
  await expect(page.locator("#erro-operacao")).toHaveText(
    `Você não tem ${moeda} suficiente para essa venda. Confira as compras registradas.`,
  );
  await expect(linhasDeTeste(page)).toHaveCount(1);

  // Excluir pede confirmação; cancelando, continua lá.
  const excluir = linhasDeTeste(page).getByRole("button", { name: /^Excluir/ });
  page.once("dialog", (d) => d.dismiss());
  await excluir.click();
  await expect(linhasDeTeste(page)).toHaveCount(1);

  // Confirmando, some.
  page.once("dialog", (d) => d.accept());
  await excluir.click();
  await expect(linhasDeTeste(page)).toHaveCount(0);
});
