import { expect, test, type Page } from "@playwright/test";
import { MOEDAS } from "../../src/lib/moedas";

import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Usa a API real da Binance: precisa de internet. Começa logado (login.setup.ts).
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

/** Aba pelo nome exato ("4h" sozinho também casaria com "24h"). */
const aba = (page: Page, nome: "4h" | "24h") => page.getByRole("tab", { name: nome, exact: true });

/** Lê, na ordem da tela, os valores da variação da janela. Sem dado vira null. */
async function valoresNaTela(page: Page, janela: "4h" | "24h") {
  const cartoes = page.getByTestId("cartao-moeda");
  await expect(cartoes).toHaveCount(MOEDAS.length);
  return cartoes.evaluateAll(
    (els, j) =>
      els.map((el) => {
        const v = el.querySelector(`[data-variacao="${j}"]`)?.getAttribute("data-valor");
        return v ? Number(v) : null;
      }),
    janela,
  );
}

function conferirOrdemDecrescente(valores: (number | null)[]) {
  const primeiroNull = valores.indexOf(null);
  const comDado = primeiroNull === -1 ? valores : valores.slice(0, primeiroNull);
  // Depois do primeiro "sem dado", só pode ter "sem dado".
  if (primeiroNull !== -1) expect(valores.slice(primeiroNull).every((v) => v === null)).toBe(true);
  for (let i = 1; i < comDado.length; i++) {
    expect(comDado[i - 1]!).toBeGreaterThanOrEqual(comDado[i]!);
  }
}

test("ranking abre na aba 4h, ordenado da maior alta para a maior queda (F2)", async ({ page }) => {
  await page.goto("/");
  await expect(aba(page, "4h")).toHaveAttribute("aria-selected", "true");
  conferirOrdemDecrescente(await valoresNaTela(page, "4h"));
  await expect(page.getByLabel("Posição 1", { exact: true })).toBeVisible();
});

test("trocar para 24h reordena e guarda a aba na URL (F2)", async ({ page }) => {
  await page.goto("/");
  await aba(page, "24h").click();

  await expect(page).toHaveURL(/[?&]janela=24h/);
  await expect(aba(page, "24h")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#lista-ranking")).toHaveAttribute("data-janela", "24h");
  conferirOrdemDecrescente(await valoresNaTela(page, "24h"));

  // Recarregar mantém a aba escolhida.
  await page.reload();
  await expect(aba(page, "24h")).toHaveAttribute("aria-selected", "true");
  conferirOrdemDecrescente(await valoresNaTela(page, "24h"));
});

test("setas do teclado trocam a aba do ranking (item 4)", async ({ page }) => {
  await page.goto("/");
  await aba(page, "4h").focus();
  await page.keyboard.press("ArrowRight");
  await expect(aba(page, "24h")).toHaveAttribute("aria-selected", "true");
  await expect(aba(page, "24h")).toBeFocused();
  await expect(page).toHaveURL(/[?&]janela=24h/);

  await page.keyboard.press("Home");
  await expect(aba(page, "4h")).toHaveAttribute("aria-selected", "true");
  await expect(aba(page, "4h")).toBeFocused();
});
