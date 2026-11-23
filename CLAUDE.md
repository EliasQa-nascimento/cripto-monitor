@AGENTS.md

# Cripto Monitor

Plano completo, etapas e critérios de aceite: **PROJETO.md** (fonte da verdade). Manuais em `docs/`.
Fluxo de cada etapa: **explica → Elias aprova → executa → mostra como testar**.

## Regras do projeto
- PowerShell do Elias: usar `npm.cmd` / `npx.cmd` (o `npm.ps1` é bloqueado).
- Porta **3010** (`npm.cmd run dev`). A 3000 é do Josema/Rotina.
- Lista de moedas: só em `src/lib/moedas.ts` **e** `supabase/migrations/20261122000300_seed_moedas.sql` (um teste confere se batem).
- Next.js 16: ler `node_modules/next/dist/docs/` antes de usar API nova. Dado dinâmico vai dentro de `<Suspense>` + `connection()` (senão dá o erro "blocking-prerender"). Qualquer função de servidor que lê sessão/Supabase começa com `await connection()` (o Supabase usa `Date.now()`).
- Cotações: Binance via `data-api.binance.vision` (sem chave), câmbio pela AwesomeAPI.
- Login: Supabase Auth. 1ª trava `src/proxy.ts`, 2ª trava `obterUsuario()` em `src/lib/auth.ts` (chamar em toda parte da tela que mostra dados e em toda Server Action nova).
- Visual: skill `layout-3d`, tokens em `src/app/globals.css` (verde `--cor-alta`, vermelho `--cor-queda`).
- Testes: `npm.cmd run test` (Vitest: unit + banco no PGlite), `npm.cmd run test:e2e` (Playwright, sobe o servidor sozinho, precisa de internet e do `.env.local` com `E2E_EMAIL`/`E2E_SENHA`).
- `.env.local`: nunca ler nem mostrar valores; só conferir se os campos estão preenchidos.
- Commits: skill `commits`, um branch `feat/...` por etapa, sem push sem pedir. No PowerShell, mensagem com aspas → `git commit -F arquivo.txt`.
- Não regravar arquivos com `Get-Content`/`Set-Content` do PowerShell 5.1: estraga os acentos. Usar as ferramentas de edição.
- Ao fechar etapas grandes (4, 5, 8, 9): skill `docs` (3 manuais em `docs/`).

## Estado

### 22/11/2026 noite: HYPE e layout "estilo corretora" publicados
**HYPE:** no ar (banco de produção trocado pelo Elias; 33/33 E2E em produção). **Telegram:** confirmado.

**Layout estilo app de corretora (publicado, branch `feat/layout-corretora`):**
- Sempre escuro (tirar o modo claro). Fundo grafite ~`#181a20`, cartões ~`#1e2329`, destaque amarelo ~`#f0b90b` com texto preto nos botões; verde/vermelho seguem para alta/queda. Visual plano (sem sombra 3D pesada), botão com leve afundar.
- Início: ranking em tabela (preço US$ em negrito + R$ embaixo em cinza, variação em etiqueta preenchida verde/vermelha); abas em texto.
- Carteira: total grande no topo + lucro colorido embaixo; botão amarelo "Nova operação".
- Celular: menu fixo embaixo com ícones (Início, Carteira, Especialistas, Alertas); computador: em cima.
- Sem logo/nome/identidade da Binance, só o estilo. Só visual; E2E tem que continuar passando. Mostrar na 3010 antes de publicar.
- Fear & Greed e mini gráfico: anotados no `docs/MANUAL-DE-MELHORIAS.md` (itens 11 e 12).
- Login: fundo `components/FundoMercado.tsx` (velas SVG com semente fixa + moedas douradas, CSS inline em `<style>`) e título "Suas criptos em US$ e R$".
- Classes: `card-3d`/`vidro` = cartão plano; `aba-3d` = chip/botão cinza; `aba-texto` = aba sublinhada; `menu-principal`/`item-menu` = menu (embaixo no celular); `etiqueta-variacao`. Variacao tem `estilo="etiqueta" | "texto"`.
- Pegadinha: **não rodar `npm.cmd run build` com o `npm.cmd run dev` ligado** (os dois usam `.next`; o dev passa a servir CSS velho e o E2E fica instável). Se acontecer: parar o dev, apagar `.next`, subir de novo.

**Feito depois (branches empilhados, aguardando ok para publicar):**
- `feat/trocar-senha`: `/conta` (abre pelo "Olá, nome"), `src/lib/senha.ts`, `app/conta/acoes.ts` (confere a senha atual com signInWithPassword e depois updateUser), `FormTrocarSenha`. E2E nunca troca a senha de verdade.
- `feat/medo-ganancia` (sobre o anterior): item 11, `src/lib/medo-ganancia.ts` (alternative.me, sem chave, null se falhar) + `components/MedidorMedoGanancia.tsx` (meio-círculo SVG) no Início, em `<Suspense>` próprio.
- Ambos publicados (39/39 E2E em produção) + fonte alternative.me no cartão.
- `feat/mini-grafico`: item 12, `src/lib/historico.ts` (klines 1h, 25 pontos, só pares USDT; `serieDaCarteira` com quantidades de hoje) + `components/MiniGrafico.tsx`. Corrigido também: no celular o menu fixo cobria o link 📝 das últimas linhas (`scroll-padding-bottom` no `html`) e a bolinha da sigla some abaixo de `sm`. "Esqueci a senha" por e-mail precisa de SMTP próprio (Resend).

**Publicado:** https://cripto-monitor-eta.vercel.app (Vercel, `gru1`). Repositório privado `github.com/EliasQa-nascimento/cripto-monitor`. **Push na `main` publica sozinho**: só fazer merge na `main` com testes verdes e com aprovação do Elias. Novas etapas: branch `feat/...` a partir da `main`.
Testar produção: `$env:E2E_BASE_URL='https://cripto-monitor-eta.vercel.app'; npx.cmd playwright test`.

**Feito:** Etapas 1 a 4 + banco no Supabase (projeto `cripto-monitor`, São Paulo, 2 usuários, sign-up desligado) + 1º deploy (cabeçalhos de segurança, revisão `seguranca` ok). 65 testes unitários/banco + 19 E2E (local e produção) + lint + build passando. Detalhes em `docs/MANUAL-TECNICO.md`.

**Etapa 5 (Carteira) pronta** no branch `feat/carteira`: `src/lib/carteira.ts` (puro), `carteira-dados.ts`, `src/app/carteira/{page,acoes}.ts(x)`, `components/{Carteira,FormOperacao,BotaoExcluirOperacao,Cabecalho,Navegacao}.tsx`. 99 unit + 25 E2E. O E2E da carteira grava no Supabase real com marca `e2e-...` e apaga no fim.

Etapa 5 publicada (25/25 E2E em produção). **Etapa 7 pronta** no branch `feat/atualizacao`: `/api/cron` (`CRON_SECRET`, `vercel.json` crons), `src/lib/{cron,cotacoes-reserva,cotacoes-banco,cotacoes-servidor}.ts`, `supabase/admin.ts` (service_role), botão `BotaoAtualizar`. 113 unit + 29 E2E. `CRON_SECRET` gerado no `.env.local`.

**Etapa 6 pronta** no branch `feat/especialistas` (empilhado sobre `feat/atualizacao`): `/especialistas`, `src/lib/especialistas{,-dados}.ts`, `components/{Especialistas,FormEspecialista,FormAnotacao,BotaoExcluir}.tsx`. 142 unit + 31 E2E.

Etapas 6 e 7 publicadas (31/31 E2E e cron em produção OK). **Etapa 8 (Telegram)** no branch `feat/telegram`: `/alertas`, `src/lib/{alertas,alertas-servidor,telegram}.ts`, `components/{Alertas,FormAlerta,ConectarTelegram}.tsx`; cron também confere alertas e manda resumo. 158 unit + 33 E2E. E2E de alertas usa preço 987.654.321 (nunca dispara).

Etapa 8 publicada (33/33 E2E em produção). Bot **@Cripto_monitor_elias_carlos_bot** (token no `.env.local` e na Vercel Production). Telegram do Elias conectado; cron de produção enviou o resumo (`resumos: 1`) em 22/11/2026.

**MVP completo e no ar (Etapas 1 a 9).** Próximos possíveis:
- Carlos conectar o Telegram dele (página Alertas).
- Etapa 10 (pontuação "vale a pena olhar"): esperar os critérios do Carlos.
- Melhorias em `docs/MANUAL-DE-MELHORIAS.md` (esqueci a senha, alertas a cada 15 min, % desde a anotação…).
- Se o dólar ficar "aprox. pelo USDT" com frequência em produção: investigar a AwesomeAPI a partir da Vercel (`src/lib/cambio.ts`).

**Pendente do Elias:**
- Confirmar com o Carlos: qual é a 10ª moeda e a lista inicial de especialistas.
- Opcional: Supabase → Authentication → URL Configuration → Site URL = endereço publicado (necessário só para "esqueci a senha").

**Problemas abertos:**
- Fallback "dados desatualizados" (F1) só em memória: na Etapa 7 gravar em `cotacoes_atuais`.
- USDT aparece a ~US$ 1,03 no fim de semana (AwesomeAPI parada na sexta). Não é bug.

**Decisões do Elias:**
- Especialistas: só atalhos para os perfis + anotações por moeda, sem puxar posts do Instagram (Etapa 6).
- Banco inteiro feito de uma vez, com guia de queries.
- Cores: paleta sugerida pela `layout-3d` (ainda não confirmada explicitamente).
- Documentação: 3 manuais (o app tem 2 usuários).
- 22/11: publicar já o que existe (Etapa 9 antecipada) e subir as próximas etapas uma a uma. Branches juntados na `main`, repositório privado.
