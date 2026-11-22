import { expect, test, type Page } from "@playwright/test";
import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// O Next também põe um role="alert" invisível (anúncio de rota): por isso o id.
const erroSenha = (page: Page) => page.locator("#erro-senha");

// Começa logado. NUNCA troca a senha de verdade (a conta de teste ficaria sem acesso):
// só confere que o caminho existe e que os erros aparecem.
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

test("Minha conta abre pelo nome e recusa confirmação diferente", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Minha conta/ }).click();
  await expect(page).toHaveURL(/\/conta$/);
  await expect(page.getByRole("heading", { name: "Trocar senha" })).toBeVisible();

  await page.getByLabel("Senha atual").fill("qualquer123"); // nem chega ao Supabase
  await page.getByLabel("Nova senha", { exact: true }).fill("NovaSenha2026");
  await page.getByLabel("Repita a nova senha").fill("NovaSenha2027");
  await page.getByRole("button", { name: "Trocar senha" }).click();
  await expect(erroSenha(page)).toHaveText("A confirmação não é igual à nova senha.");
});

test("senha atual errada não troca nada e mantém a sessão", async ({ page }) => {
  await page.goto("/conta");
  await page.getByLabel("Senha atual").fill("senha-errada-e2e-1");
  await page.getByLabel("Nova senha", { exact: true }).fill("NovaSenha2026");
  await page.getByLabel("Repita a nova senha").fill("NovaSenha2026");
  await page.getByRole("button", { name: "Trocar senha" }).click();
  await expect(erroSenha(page)).toHaveText("A senha atual está incorreta.");

  // Continua logado.
  await page.goto("/");
  await expect(page.getByTestId("nome-usuario")).toBeVisible();
});
