/**
 * Especialistas e anotações (Etapa 6). Validação pura, testada sem banco.
 * Só ATALHOS para os perfis: o app não puxa posts (a API do Instagram não permite).
 */
import { buscarMoeda } from "./moedas";

export const PLATAFORMAS = ["instagram", "youtube", "x", "tiktok", "site", "outro"] as const;
export type Plataforma = (typeof PLATAFORMAS)[number];

export const NOME_PLATAFORMA: Record<Plataforma, string> = {
  instagram: "Instagram",
  youtube: "YouTube",
  x: "X (Twitter)",
  tiktok: "TikTok",
  site: "Site",
  outro: "Outro",
};

export type Especialista = {
  id: string;
  nome: string;
  plataforma: Plataforma;
  url: string;
  moedas: string[];
  observacao: string | null;
  ehMeu: boolean;
  /** Nome de quem cadastrou (null se não deu para saber). */
  autorNome: string | null;
};

export type Anotacao = {
  id: string;
  simbolo: string;
  texto: string;
  especialistaId: string | null;
  especialistaNome: string | null;
  precoUsdNaHora: number | null;
  compartilhada: boolean;
  criadoEm: string;
  ehMinha: boolean;
  /** Nome de quem escreveu (null se não deu para saber). */
  autorNome: string | null;
};

/** Descobre a rede pelo endereço. */
export function detectarPlataforma(url: string): Plataforma {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\.|^m\./, "");
  } catch {
    return "outro";
  }
  if (host === "instagram.com" || host.endsWith(".instagram.com")) return "instagram";
  if (host === "youtube.com" || host === "youtu.be" || host.endsWith(".youtube.com")) return "youtube";
  if (host === "x.com" || host === "twitter.com") return "x";
  if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
  return "site";
}

/** Aceita "instagram.com/fulano" e completa com https://. Recusa http:// e esquemas estranhos. */
export function normalizarUrl(texto: string): string | null {
  let t = texto.trim();
  if (!t) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) t = `https://${t}`;
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !u.hostname.includes(".")) return null;
  return u.toString();
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ehUuid = (v: string) => UUID.test(v);

export type NovoEspecialista = Omit<Especialista, "id" | "ehMeu" | "autorNome">;

export function validarEspecialista(campos: {
  nome: string;
  plataforma: string;
  url: string;
  moedas: string[];
  observacao: string;
}): { ok: true; especialista: NovoEspecialista } | { ok: false; erro: string } {
  const nome = campos.nome.trim();
  if (!nome) return { ok: false, erro: "Digite o nome do especialista." };
  if (nome.length > 100) return { ok: false, erro: "O nome pode ter no máximo 100 caracteres." };

  const url = normalizarUrl(campos.url);
  if (!url) return { ok: false, erro: "Cole o link do perfil, começando com https:// (ex.: https://instagram.com/fulano)." };

  let plataforma: Plataforma;
  if (campos.plataforma === "auto" || campos.plataforma === "") plataforma = detectarPlataforma(url);
  else if ((PLATAFORMAS as readonly string[]).includes(campos.plataforma)) plataforma = campos.plataforma as Plataforma;
  else return { ok: false, erro: "Escolha a rede social." };

  const moedas: string[] = [];
  for (const s of campos.moedas) {
    const m = buscarMoeda(s);
    if (!m) return { ok: false, erro: "Só moedas da lista." };
    if (!moedas.includes(m.simbolo)) moedas.push(m.simbolo);
  }

  const observacao = campos.observacao.trim();
  if (observacao.length > 500) return { ok: false, erro: "A observação pode ter no máximo 500 caracteres." };

  return { ok: true, especialista: { nome, plataforma, url, moedas, observacao: observacao || null } };
}

/** Quanto a moeda andou desde a anotação, em % ("+12% desde a dica"). null se falta um dos preços. */
export function variacaoDesdeAnotacao(precoNaHora: number | null, precoAgora: number | null | undefined): number | null {
  if (precoNaHora === null || precoAgora == null || !(precoNaHora > 0) || !Number.isFinite(precoAgora)) return null;
  return ((precoAgora - precoNaHora) / precoNaHora) * 100;
}

export type NovaAnotacao = { simbolo: string; texto: string; especialistaId: string | null; compartilhada: boolean };

export function validarAnotacao(campos: {
  simbolo: string;
  texto: string;
  especialistaId: string;
  compartilhada: boolean;
}): { ok: true; anotacao: NovaAnotacao } | { ok: false; erro: string } {
  const moeda = buscarMoeda(campos.simbolo);
  if (!moeda) return { ok: false, erro: "Escolha uma moeda da lista." };
  const texto = campos.texto.trim();
  if (!texto) return { ok: false, erro: "Escreva a anotação." };
  if (texto.length > 2000) return { ok: false, erro: "A anotação pode ter no máximo 2000 caracteres." };
  const id = campos.especialistaId.trim();
  if (id && !ehUuid(id)) return { ok: false, erro: "Especialista inválido." };
  return {
    ok: true,
    anotacao: { simbolo: moeda.simbolo, texto, especialistaId: id || null, compartilhada: campos.compartilhada },
  };
}
