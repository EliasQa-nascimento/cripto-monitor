import { expect, test, type Page } from "@playwright/test";
import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

// Começa logado. Grava no Supabase real com MARCA única e apaga no fim, mesmo se falhar.
test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);

/** Moeda por projeto: desktop e celular rodam em paralelo sem se atrapalhar. */
const MOEDA: Record<string, string> = { desktop: "ZEC", celular: "AVAX" };
let marca = "";
let moeda = "";

test.beforeEach(async ({}, info) => {
  moeda = MOEDA[info.project.name] ?? "ZEC";
  marca = `e2e-${info.project.name}-${Date.now()}`;
});

async function apagarTudoDaMarca(page: Page) {
  page.on("dialog", (d) => d.accept());
  await page.goto("/especialistas");
  // Anotações antes (apontam para o especialista).
  for (const testId of ["anotacao", "especialista"]) {
    const itens = page.getByTestId(testId).filter({ hasText: marca });
    while ((await itens.count()) > 0) {
      const antes = await itens.count();
      await itens.first().getByRole("button", { name: /^Excluir/ }).click();
      await expect(itens).toHaveCount(antes - 1);
    }
  }
}

test.afterEach(async ({ page }) => apagarTudoDaMarca(page));

test("cadastra especialista, abre o perfil e anota sobre a moeda (Etapa 6)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Especialistas", exact: true }).click();
  await expect(page).toHaveURL(/\/especialistas$/);

  // Link inválido é recusado.
  await page.getByLabel("Nome", { exact: true }).fill(marca);
  await page.getByLabel("Link do perfil").fill("http://inseguro.com/x");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.locator("#erro-especialista")).toContainText("https://");
  // O que foi digitado não pode sumir quando dá erro.
  await expect(page.getByLabel("Nome", { exact: true })).toHaveValue(marca);

  // Cadastro válido: rede detectada pelo link, moeda marcada.
  await page.getByLabel("Link do perfil").fill("instagram.com/perfil_de_teste");
  await page.getByRole("checkbox", { name: moeda }).check();
  await page.getByRole("button", { name: "Cadastrar" }).click();
  const cartao = page.getByTestId("especialista").filter({ hasText: marca });
  await expect(cartao).toHaveCount(1);
  await expect(cartao).toContainText("Instagram");

  // "Abrir perfil" vai para o link certo, em outra aba e sem vazar a origem.
  const link = cartao.getByRole("link", { name: /Abrir perfil/ });
  await expect(link).toHaveAttribute("href", "https://instagram.com/perfil_de_teste");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);

  // Anotação ligada ao especialista e à moeda.
  await page.getByLabel("Moeda", { exact: true }).selectOption(moeda);
  await page.getByLabel("Quem disse (opcional)").selectOption({ label: marca });
  await page.getByLabel("Anotação", { exact: true }).fill(`${marca} disse que vai subir`);
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await expect(page.getByTestId("anotacao").filter({ hasText: marca })).toHaveCount(1);

  // Vista pela moeda: a partir do cartão do painel.
  await page.goto("/");
  await page.getByRole("link", { name: `Anotações e especialistas sobre ${moeda}` }).click();
  await expect(page).toHaveURL(new RegExp(`/especialistas\\?moeda=${moeda}$`));
  const anotacao = page.getByTestId("anotacao").filter({ hasText: marca });
  await expect(anotacao).toContainText(moeda);
  await expect(anotacao).toContainText("🔒 só você");
  // Item 8: com o preço da hora guardado, mostra quanto andou desde então.
  if ((await anotacao.textContent())?.includes("preço na hora")) {
    await expect(anotacao.getByTestId("desde-anotacao")).toContainText(/[+-]?\d+,\d{2}% desde a anotação/);
  }
  await expect(page.getByTestId("especialista").filter({ hasText: marca })).toHaveCount(1);
});
