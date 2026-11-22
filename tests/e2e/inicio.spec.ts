import { expect, test } from "@playwright/test";
import { MOEDAS } from "../../src/lib/moedas";

import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Usa a API real da Binance/AwesomeAPI: precisa de internet. Começa logado (login.setup.ts).
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

test("a página inicial abre com o título e o aviso", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Cripto Monitor" })).toBeVisible();
  await expect(page.getByText("Não é recomendação de investimento")).toBeVisible();
});

test("mostra cada moeda com preço em USD e BRL e variação 4h/24h (F1)", async ({ page }) => {
  await page.goto("/");
  const cartoes = page.getByTestId("cartao-moeda");
  await expect(cartoes).toHaveCount(MOEDAS.length);

  for (const m of MOEDAS) {
    const cartao = page.locator(`[data-testid="cartao-moeda"][data-simbolo="${m.simbolo}"]`);
    await expect(cartao.locator('[data-preco="usd"]')).toContainText("US$");
    await expect(cartao.locator('[data-preco="brl"]')).toContainText("R$");
    await expect(cartao.locator('[data-variacao="4h"]')).toBeVisible();
    await expect(cartao.locator('[data-variacao="24h"]')).toBeVisible();
  }
  await expect(page.getByText(/Atualizado em/)).toBeVisible();
});

test("mostra o medidor Medo e Ganância com valor de 0 a 100 (item 11)", async ({ page }) => {
  await page.goto("/");
  const medidor = page.getByTestId("medo-ganancia");
  // Depende da alternative.me: se ela estiver fora, o medidor some de propósito.
  await expect(medidor).toBeVisible();
  const valor = Number(await medidor.getAttribute("data-valor"));
  expect(valor).toBeGreaterThanOrEqual(0);
  expect(valor).toBeLessThanOrEqual(100);
  await expect(medidor).toContainText(/Medo extremo|Medo|Neutro|Ganância extrema|Ganância/);
});
