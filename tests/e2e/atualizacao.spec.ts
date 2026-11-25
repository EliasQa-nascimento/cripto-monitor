import { expect, test } from "@playwright/test";
import { MOEDAS } from "../../src/lib/moedas";
import { MOTIVO_SEM_CREDENCIAIS, TEM_CREDENCIAIS } from "./credenciais";

test("rota do cron recusa quem não tem a senha (F5)", async ({ request }) => {
  const semSenha = await request.get("/api/cron", { maxRedirects: 0 });
  expect(semSenha.status()).toBe(401);
  const senhaErrada = await request.get("/api/cron", {
    maxRedirects: 0,
    headers: { Authorization: "Bearer senha-errada-mas-bem-comprida-000" },
  });
  expect(senhaErrada.status()).toBe(401);
});

test("rota dos alertas de 15 min recusa sem senha e responde com a senha certa", async ({ request }) => {
  const semSenha = await request.get("/api/cron/alertas", { maxRedirects: 0 });
  expect(semSenha.status()).toBe(401);
  const senhaErrada = await request.get("/api/cron/alertas", {
    maxRedirects: 0,
    headers: { Authorization: "Bearer senha-errada-mas-bem-comprida-000" },
  });
  expect(senhaErrada.status()).toBe(401);

  // Com a senha certa (CRON_SECRET do .env.local): só confere alertas, não manda resumo.
  test.skip(!process.env.CRON_SECRET, "sem CRON_SECRET no .env.local");
  const certa = await request.get("/api/cron/alertas", {
    maxRedirects: 0,
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(certa.status()).toBe(200);
  const corpo = await certa.json();
  expect(corpo.ok).toBe(true);
  expect(typeof corpo.pendentes).toBe("number");
});

test("Atualizar agora busca de novo e mantém a tela inteira (F5)", async ({ page }) => {
  test.skip(!TEM_CREDENCIAIS, MOTIVO_SEM_CREDENCIAIS);
  await page.goto("/?janela=24h");
  const horario = page.getByTestId("atualizado-em");
  await expect(horario).toBeVisible();
  const antes = await horario.textContent();

  const botao = page.getByRole("button", { name: /Atualizar agora/ });
  const resposta = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await botao.click();
  await resposta;

  await expect(botao).toBeEnabled();
  await expect(page.getByTestId("cartao-moeda")).toHaveCount(MOEDAS.length);
  await expect(page).toHaveURL(/janela=24h/); // não perde a aba escolhida
  // Horário "dd/mm, hh:mm": igual (mesmo minuto) ou mais novo, nunca mais velho.
  expect((await horario.textContent())! >= antes!).toBe(true);
});
