/** Regras e mensagens da troca de senha. Puro: sem Supabase, fácil de testar. */

export type EstadoSenha = { erro: string | null; ok: boolean };

export const ESTADO_SENHA_INICIAL: EstadoSenha = { erro: null, ok: false };

export const SENHA_MINIMO = 8;

export const MSG_SENHA_CAMPOS = "Preencha os três campos.";
export const MSG_SENHA_CURTA = `A nova senha precisa ter pelo menos ${SENHA_MINIMO} caracteres.`;
export const MSG_SENHA_FRACA = "Use letras e números na nova senha.";
export const MSG_SENHA_DIFERENTES = "A confirmação não é igual à nova senha.";
export const MSG_SENHA_IGUAL = "A nova senha precisa ser diferente da atual.";
export const MSG_SENHA_ATUAL_ERRADA = "A senha atual está incorreta.";
export const MSG_SENHA_FALHA = "Não foi possível trocar a senha agora. Tente de novo em instantes.";
export const MSG_SENHA_OK = "Senha trocada. Use a nova senha no próximo acesso.";

export function validarTrocaDeSenha(
  atual: string,
  nova: string,
  confirmacao: string,
): { ok: true } | { ok: false; erro: string } {
  if (!atual || !nova || !confirmacao) return { ok: false, erro: MSG_SENHA_CAMPOS };
  if (nova.length < SENHA_MINIMO) return { ok: false, erro: MSG_SENHA_CURTA };
  if (!/[A-Za-zÀ-ÿ]/.test(nova) || !/\d/.test(nova)) return { ok: false, erro: MSG_SENHA_FRACA };
  if (nova !== confirmacao) return { ok: false, erro: MSG_SENHA_DIFERENTES };
  if (nova === atual) return { ok: false, erro: MSG_SENHA_IGUAL };
  return { ok: true };
}

/** Traduz o erro do Supabase ao gravar a nova senha. */
export function mensagemErroNovaSenha(erro: { status?: number; code?: string } | null): string {
  if (!erro) return MSG_SENHA_FALHA;
  if (erro.status === 429 || erro.code === "over_request_rate_limit")
    return "Muitas tentativas. Espere alguns minutos e tente de novo.";
  if (erro.code === "same_password") return MSG_SENHA_IGUAL;
  if (erro.code === "weak_password") return MSG_SENHA_FRACA;
  return MSG_SENHA_FALHA;
}
