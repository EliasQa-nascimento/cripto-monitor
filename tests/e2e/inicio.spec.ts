import { expect, test } from "@playwright/test";

test("a página inicial abre com o título e o aviso", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Cripto Monitor" })).toBeVisible();
  await expect(page.getByText("Não é recomendação de investimento")).toBeVisible();
});
