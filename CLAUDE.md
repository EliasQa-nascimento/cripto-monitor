@AGENTS.md

# Cripto Monitor

Plano completo, etapas e critérios de aceite: **PROJETO.md** (fonte da verdade).
Fluxo de cada etapa: **explica → Elias aprova → executa → mostra como testar**.

## Regras do projeto
- PowerShell do Elias: usar `npm.cmd` / `npx.cmd` (o `npm.ps1` é bloqueado).
- Porta **3010** (`npm.cmd run dev`). A 3000 é do Josema/Rotina.
- Lista de moedas: só em `src/lib/moedas.ts` **e** `supabase/migrations/20261122000300_seed_moedas.sql` (um teste confere se batem).
- Next.js 16: ler `node_modules/next/dist/docs/` antes de usar API nova. Dado dinâmico vai dentro de `<Suspense>` + `connection()` (senão dá o erro "blocking-prerender").
- Cotações: Binance via `data-api.binance.vision` (sem chave), câmbio pela AwesomeAPI.
- Visual: skill `layout-3d`, tokens em `src/app/globals.css` (verde `--cor-alta`, vermelho `--cor-queda`).
- Testes: `npm.cmd run test` (Vitest: unit + banco no PGlite), `npm.cmd run test:e2e` (Playwright, sobe o servidor sozinho, precisa de internet).
- Commits: skill `commits`, um branch `feat/...` por etapa, sem push sem pedir.
- Não regravar arquivos com `Get-Content`/`Set-Content` do PowerShell 5.1: estraga os acentos. Usar as ferramentas de edição.

## Estado

### PAUSA 22/11/2026 (Etapa 4 planejada, não começada)
**Onde paramos:** plano da Etapa 4 (Login) apresentado ao Elias, **ainda sem aprovação explícita**. Nenhum código da Etapa 4 escrito; branch `feat/ranking` limpo. Leitura já feita: `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md` e `03-api-reference/03-file-conventions/proxy.md`.

**Elias estava fazendo:** criar o projeto novo `cripto-monitor` no Supabase. Ele já tem 2 projetos lá; o plano grátis permite 2 ativos, então talvez precise pausar um antigo (não o do Josema/Rotina, se estiver em uso). Depois: rodar migrações 100 → 200 → 300, criar 2 usuários (Auto Confirm, desligar sign-up), rodar `verificar.sql`, criar `.env.local`. **Não usar um projeto existente.**

**Plano da Etapa 4 (próximo passo exato, assim que o Elias aprovar):**
1. `git switch -c feat/login`; `npm.cmd install @supabase/ssr @supabase/supabase-js`.
2. `src/lib/supabase/` (cliente servidor + navegador).
3. `src/proxy.ts`: renova sessão, sem login → `/login`; logado em `/login` → `/`. Matcher exclui estáticos.
4. DAL `src/lib/auth.ts` (`getUser()`, redirect) usado dentro do `<Suspense>`; Server Actions entrar/sair se autorizam sozinhas.
5. Tela `/login` (layout-3d, erro genérico "E-mail ou senha incorretos"), "Olá, <nome>" + botão Sair no painel.
6. Testes: unit (regra de redirecionamento, mensagens); E2E (sem login → /login, senha errada, login certo, sair). Logado usa `E2E_EMAIL`/`E2E_SENHA` do `.env.local` (pula se ausente; nunca ler/mostrar os valores).
7. Skill `docs` ao fim.

**Pendente:** HYPER ou HYPE (volume da HYPER é só ~US$ 435 mil/24h; se for HYPE, trocar antes do seed 300 ou depois via COMO-USAR).

Branches empilhados: `main` (Etapa 1) → `feat/banco` → `feat/cotacoes` (Etapa 2) → `feat/ranking` (Etapa 3, atual).

**Feito:**
- Etapa 1 (esqueleto), banco completo (`supabase/*`, testes em `tests/db/`), Etapa 2 (cotações).
- Etapa 3 (ranking): `src/lib/ranking.ts` (ordenação pura + `lerJanela`), `src/components/RankingCotacoes.tsx` (abas 4h/24h, cliente, aba guardada em `?janela=` via `history.replaceState`, sem rebuscar a Binance), classe `.aba-3d` no `globals.css`. Testes: `tests/unit/ranking.test.ts`, `tests/e2e/ranking.spec.ts`.
- 50 testes unitários + 8 E2E + lint + build passando.

**Próximo:** Etapa 4 (Login), que precisa do Supabase criado pelo Elias.

**Pendente do Elias:**
- Rodar o SQL no Supabase seguindo `supabase/COMO-USAR.md` e preencher `.env.local`.
- Confirmar com o Carlos: HYPER ou HYPE, qual é a 10ª moeda, Telegram ok, lista inicial de especialistas.
- Decidir se junta os branches na `main`.

**Problemas abertos:**
- Fallback "dados desatualizados" (F1) só em memória: na Etapa 7 gravar em `cotacoes_atuais`.
- USDT aparece a ~US$ 1,03 no fim de semana (AwesomeAPI parada na sexta). Não é bug.

**Decisões do Elias:**
- Especialistas: só atalhos para os perfis + anotações por moeda, sem puxar posts do Instagram (Etapa 6).
- Banco inteiro feito de uma vez, com guia de queries.
- Cores: paleta sugerida pela `layout-3d` (ainda não confirmada explicitamente).
