import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Lê E2E_EMAIL/E2E_SENHA do .env.local (o Next lê sozinho, o Playwright não).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

/** Arquivo com a sessão logada, criado pelo tests/e2e/login.setup.ts (fora do Git). */
export const SESSAO = "playwright/.auth/usuario.json";
const temCredenciais = Boolean(process.env.E2E_EMAIL && process.env.E2E_SENHA);

// Sem E2E_BASE_URL: sobe o próprio servidor na porta 3010 (a 3000 é do Josema/Rotina).
// Com E2E_BASE_URL (ex.: o site publicado): testa lá e não sobe servidor.
const urlExterna = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  use: {
    baseURL: urlExterna ?? "http://localhost:3010",
    trace: "on-first-retry",
  },
  projects: [
    { name: "login", testMatch: /login\.setup\.ts/ },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], storageState: temCredenciais ? SESSAO : undefined },
      dependencies: ["login"],
    },
    {
      name: "celular",
      use: { ...devices["Pixel 7"], storageState: temCredenciais ? SESSAO : undefined },
      dependencies: ["login"],
    },
  ],
  webServer: urlExterna
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3010/login",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
