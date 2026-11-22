import { expect, test as setup } from "@playwright/test";
import { SESSAO } from "../../playwright.config";
import { E2E_EMAIL, E2E_SENHA, MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Entra uma vez e guarda a sessão; os outros testes já começam logados.
setup("entrar e guardar a sessão", async ({ page }) => {
  setup.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(E2E_EMAIL);
  await page.getByLabel("Senha").fill(E2E_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByTestId("nome-usuario")).toBeVisible();
  await page.context().storageState({ path: SESSAO });
});
