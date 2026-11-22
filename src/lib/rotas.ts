/** Regras de acesso às páginas (F3). Funções puras: testadas sem Supabase. */

export const ROTA_LOGIN = "/login";
export const ROTA_INICIAL = "/";

/** Páginas que abrem sem login. */
const ROTAS_PUBLICAS = [ROTA_LOGIN];

/** Rotas que o proxy não redireciona: têm proteção própria (ex.: cron com CRON_SECRET). */
const ROTAS_COM_PROTECAO_PROPRIA = ["/api/cron"];

function ehPublica(caminho: string): boolean {
  return ROTAS_PUBLICAS.some((r) => caminho === r || caminho.startsWith(`${r}/`));
}

/**
 * Só aceita destino interno ("/carteira"). Bloqueia "//site.com", "https://..." e "/\site"
 * para ninguém usar o link de login para mandar a pessoa a um site falso.
 */
export function destinoSeguro(valor: string | null | undefined): string {
  if (!valor || !valor.startsWith("/") || valor.startsWith("//") || valor.includes("\\")) {
    return ROTA_INICIAL;
  }
  if (ehPublica(valor.split("?")[0])) return ROTA_INICIAL;
  return valor;
}

/**
 * Para onde mandar a pessoa, ou null se ela pode ficar onde está.
 * - sem login em página fechada → /login?proximo=<onde queria ir>
 * - logado na tela de login → página inicial
 */
export function decidirRedirecionamento(
  caminho: string,
  busca: string,
  logado: boolean,
): string | null {
  if (ROTAS_COM_PROTECAO_PROPRIA.some((r) => caminho === r || caminho.startsWith(`${r}/`))) {
    return null;
  }
  const publica = ehPublica(caminho);
  if (!logado && !publica) {
    const destino = caminho + busca;
    return destino === ROTA_INICIAL
      ? ROTA_LOGIN
      : `${ROTA_LOGIN}?proximo=${encodeURIComponent(destino)}`;
  }
  if (logado && publica) return ROTA_INICIAL;
  return null;
}
