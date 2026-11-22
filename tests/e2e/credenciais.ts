/** Usuário de teste vindo do .env.local. Nunca escrever os valores no código. */
export const E2E_EMAIL = process.env.E2E_EMAIL ?? "";
export const E2E_SENHA = process.env.E2E_SENHA ?? "";
export const TEM_CREDENCIAIS = Boolean(E2E_EMAIL && E2E_SENHA);
export const MOTIVO_SEM_CREDENCIAIS =
  "Coloque E2E_EMAIL e E2E_SENHA no .env.local para testar com login.";
