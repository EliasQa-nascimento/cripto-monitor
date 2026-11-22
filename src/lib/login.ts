/** Validação e mensagens do login. Puro: sem Supabase, fácil de testar. */

export type EstadoLogin = { erro: string | null; email: string };

export const ESTADO_INICIAL: EstadoLogin = { erro: null, email: "" };

export const MSG_CAMPOS = "Preencha o e-mail e a senha.";
export const MSG_EMAIL_INVALIDO = "Digite um e-mail válido.";
/** Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta. */
export const MSG_CREDENCIAIS = "E-mail ou senha incorretos.";
export const MSG_MUITAS_TENTATIVAS = "Muitas tentativas. Espere alguns minutos e tente de novo.";
export const MSG_FALHA = "Não foi possível entrar agora. Verifique a internet e tente de novo.";

export function validarCampos(
  email: string,
  senha: string,
): { ok: true; email: string } | { ok: false; erro: string } {
  const limpo = email.trim().toLowerCase();
  if (!limpo || !senha) return { ok: false, erro: MSG_CAMPOS };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)) return { ok: false, erro: MSG_EMAIL_INVALIDO };
  return { ok: true, email: limpo };
}

/** Traduz o erro do Supabase Auth para uma frase para o usuário. */
export function mensagemDeErro(erro: { status?: number; code?: string } | null): string {
  if (!erro) return MSG_FALHA;
  if (erro.status === 429 || erro.code === "over_request_rate_limit") return MSG_MUITAS_TENTATIVAS;
  if (erro.status === 400 || erro.code === "invalid_credentials") return MSG_CREDENCIAIS;
  return MSG_FALHA;
}
