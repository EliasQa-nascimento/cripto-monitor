import { expect, test, type Page } from "@playwright/test";
import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Começa logado. Usa preço ABSURDO ("acima de 987.654.321") para o alerta nunca disparar
// (nada de mensagem de teste no Telegram de verdade) e apaga no fim.
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

const MOEDA: Record<string, string> = { desktop: "SOL", celular: "BNB" };
const ALVO = "987654321";
let moeda = "";

test.beforeEach(async ({}, info) => {
  moeda = MOEDA[info.project.name] ?? "SOL";
});

const meusAlertas = (page: Page) =>
  page.getByTestId("alerta").filter({ hasText: moeda }).filter({ hasText: "987.654.321" });

test.afterEach(async ({ page }) => {
  page.on("dialog", (d) => d.accept());
  await page.goto("/alertas");
  const itens = meusAlertas(page);
  while ((await itens.count()) > 0) {
    const antes = await itens.count();
    await itens.first().getByRole("button", { name: /^Excluir/ }).click();
    await expect(itens).toHaveCount(antes - 1);
  }
});

test("cria alerta de preço, mostra o preço atual e exclui (F6)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Alertas", exact: true }).click();
  await expect(page).toHaveURL(/\/alertas$/);
  await expect(page.getByTestId("telegram-status")).toBeVisible();

  // Validação
  await page.getByRole("button", { name: "Criar alerta" }).click();
  await expect(page.locator("#erro-alerta")).toHaveText("Digite o preço em dólar, maior que zero.");

  // Criar
  await page.getByLabel("Moeda", { exact: true }).selectOption(moeda);
  await expect(page.getByText(`Preço agora de ${moeda}:`)).toBeVisible();
  await page.getByLabel("Avisar quando ficar").selectOption("acima");
  await page.getByLabel("Preço (US$)").fill(ALVO);
  await page.getByRole("button", { name: "Criar alerta" }).click();

  const alerta = meusAlertas(page);
  await expect(alerta).toHaveCount(1);
  await expect(alerta).toHaveAttribute("data-estado", "pendente");
  await expect(alerta).toContainText("acima de");

  // Excluir com confirmação
  page.once("dialog", (d) => d.accept());
  await alerta.getByRole("button", { name: /^Excluir/ }).click();
  await expect(alerta).toHaveCount(0);
});
