import { expect, test, type Page } from "@playwright/test";
import { E2E_EMAIL, E2E_SENHA, MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Estes testes começam SEM login, mesmo que exista sessão salva.
test.use({ storageState: { cookies: [], origins: [] } });

test("sem login, a página inicial leva para /login (F3)", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Cripto Monitor" })).toBeVisible();
  await expect(page.getByTestId("cartao-moeda")).toHaveCount(0);
});

test("sem login, outra página leva para /login lembrando o destino (F3)", async ({ page }) => {
  await page.goto("/?janela=24h");
  await expect(page).toHaveURL(/\/login\?proximo=%2F%3Fjanela%3D24h$/);
});

// O Next também põe um role="alert" invisível na página (anúncio de rota), por isso o id.
const erroLogin = (page: Page) => page.locator("#erro-login");

test("campos vazios mostram aviso sem consultar o Supabase", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(erroLogin(page)).toHaveText("Preencha o e-mail e a senha.");
  await expect(erroLogin(page)).toHaveAttribute("role", "alert");
});

test("senha errada mostra erro genérico e continua no login (F3)", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill("ninguem@exemplo.com");
  await page.getByLabel("Senha").fill("senha-errada-123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(erroLogin(page)).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL(/\/login/);
});

test("login certo mostra o painel; Sair volta ao login (F3)", async ({ page }) => {
  test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);
  await page.goto("/?janela=24h");
  await page.getByLabel("E-mail").fill(E2E_EMAIL);
  await page.getByLabel("Senha").fill(E2E_SENHA);
  await page.getByRole("button", { name: "Entrar" }).click();

  // Volta para onde queria ir, já logado.
  await expect(page).toHaveURL(/\/\?janela=24h$/);
  await expect(page.getByTestId("nome-usuario")).toBeVisible();
  await expect(page.getByTestId("cartao-moeda").first()).toBeVisible();

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
