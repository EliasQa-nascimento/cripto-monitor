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

## Estado

### PAUSA 22/11/2026 10:30
**Feito** (branch atual `feat/cotacoes`, que contém tudo; `main` só tem a Etapa 1):
- Etapa 1 (esqueleto): commit `9584392` na `main`.
- Banco completo (`supabase/migrations/*`, `COMO-USAR.md`, `verificar.sql`, `consultas-uteis.sql`, testes em `tests/db/`): commit `ae5e8ea` em `feat/banco`.
- Etapa 2 (cotações: `src/lib/binance.ts`, `cambio.ts`, `cotacoes.ts`, `obter-cotacoes.ts`, `formatar.ts`, `src/components/*`): commit `226720e` em `feat/cotacoes`.
- 42 testes unitários + 4 E2E + lint + build passando.

**Próximo passo exato (já aprovado pelo Elias):** Etapa 3, Ranking.
1. `git switch -c feat/ranking` (a partir de `feat/cotacoes`).
2. Criar `src/lib/ranking.ts` (função pura: ordena por variação 4h ou 24h, maior alta primeiro; `null` vai para o fim; empate desempata por símbolo).
3. Testes em `tests/unit/ranking.test.ts` (empates, negativos, null).
4. Componente cliente de abas "4h" / "24h" em `ListaCotacoes` (passar `posicao` e `janelaEmDestaque` ao `CartaoMoeda`, que já aceita essas props). Lembrar da aba escolhida na URL (`?janela=24h`).
5. E2E: ler os `data-valor` dos selos e conferir a ordem decrescente nas duas abas.

**Depois:** Etapa 4 (Login), que precisa do Supabase criado pelo Elias.

**Pendente do Elias:**
- Rodar o SQL no Supabase seguindo `supabase/COMO-USAR.md` e preencher `.env.local`.
- Confirmar com o Carlos: HYPER ou HYPE, qual é a 10ª moeda, Telegram ok, lista inicial de especialistas.
- Decidir se junta os branches na `main`.

**Problemas abertos:**
- Fallback "dados desatualizados" (F1) só em memória: na Etapa 7 gravar em `cotacoes_atuais`.
- USDT aparece a ~US$ 1,03 no fim de semana (AwesomeAPI parada na sexta). Não é bug.

**Decisões do Elias nesta sessão:**
- Especialistas: só atalhos para os perfis + anotações por moeda, sem puxar posts do Instagram. Virou a Etapa 6 e as etapas seguintes subiram um número.
- Banco inteiro feito de uma vez, com guia de queries.
- Cores: paleta sugerida pela `layout-3d` (ainda não confirmada explicitamente).
