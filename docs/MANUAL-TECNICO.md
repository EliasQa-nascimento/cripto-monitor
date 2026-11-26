# Manual Técnico — Cripto Monitor

> Última atualização: **25/11/2026** (itens 4, 7, 8 e 10 do Manual de Melhorias)

## 1. Visão geral

Site para **poucas pessoas convidadas** (hoje 3: Elias, Carlos e a esposa do Carlos) acompanharem uma lista fixa de criptomoedas: preço em USD e BRL, variação de 4h e 24h e um ranking das que mais subiram. O acesso exige login. Carteira, especialistas, atualização das 9h e alertas no Telegram vêm nas próximas etapas (ver [PROJETO.md](../PROJETO.md), seção 8).

O sistema **só consulta** dados públicos. Ele não se conecta a corretoras e não compra nem vende nada.

## 2. Stack

| Tecnologia | Versão | Para que serve |
|---|---|---|
| Next.js (App Router, Cache Components, Partial Prefetching) | 16.4.6 | Páginas, Server Actions e proxy |
| React | 19.3.0 | Interface |
| TypeScript | 5 | Tipagem |
| Tailwind CSS | 4.3.3 | Estilo (tokens em `src/app/globals.css`) |
| Supabase (`@supabase/ssr` 0.12, `@supabase/supabase-js` 2.119) | — | Postgres, login (Auth) e RLS |
| Binance (`data-api.binance.vision`) | API pública | Cotações e variação 4h/24h, sem chave |
| AwesomeAPI | API pública | Câmbio USD→BRL |
| Vitest + PGlite | 5.1 / 0.5 | Testes unitários e do banco (Postgres simulado) |
| Playwright | 1.65 | Testes E2E no navegador (desktop e celular) |

## 3. Arquitetura

```mermaid
flowchart LR
  N[Navegador] -->|toda requisição| P[src/proxy.ts<br/>renova sessão<br/>sem login → /login]
  P --> L[/login<br/>FormLogin + acoes.ts/]
  P --> H[/ painel<br/>page.tsx/]
  L -->|signInWithPassword| SA[(Supabase Auth)]
  H --> S[Saudacao<br/>obterUsuario]
  H --> C[ListaCotacoes<br/>obterUsuario + obterCotacoes]
  S -->|getClaims + perfis| SB[(Supabase Postgres<br/>RLS)]
  C --> B[Binance data-api]
  C --> A[AwesomeAPI câmbio]
  C --> R[RankingCotacoes<br/>cliente: abas 4h/24h]
```

**Duas travas de login:**
1. `src/proxy.ts` roda antes de cada página. Valida o token com `getClaims()` e manda para `/login` quem não está logado, guardando o destino em `?proximo=`.
2. `src/lib/auth.ts` (`obterUsuario`) confere de novo no servidor, dentro de cada parte da tela que mostra dados. As Server Actions (`entrar`, `sair`) também se conferem sozinhas.

## 4. Estrutura de pastas

```
cripto-monitor/
├─ PROJETO.md                 # plano, critérios de aceite, andamento (fonte da verdade)
├─ CLAUDE.md / AGENTS.md      # regras para o assistente de código
├─ docs/                      # estes 3 manuais
├─ supabase/
│  ├─ migrations/             # 100 estrutura, 200 RLS, 300 moedas (rodar nesta ordem)
│  ├─ COMO-USAR.md            # passo a passo de montar o banco
│  ├─ verificar.sql           # confere se o banco ficou certo
│  └─ consultas-uteis.sql     # consultas do dia a dia
├─ src/
│  ├─ proxy.ts                # 1ª trava do login (no Next 16 o "middleware" chama "proxy")
│  ├─ app/
│  │  ├─ page.tsx             # painel: saudação + cotações + ranking
│  │  ├─ login/page.tsx       # tela de login
│  │  ├─ login/acoes.ts       # Server Actions entrar / sair
│  │  └─ globals.css          # tokens de cor e classes 3D (card-3d, botao-3d, aba-3d, campo-3d)
│  ├─ components/             # CartaoMoeda, Variacao, ListaCotacoes, RankingCotacoes, FormLogin, Saudacao
│  └─ lib/
│     ├─ moedas.ts            # lista de moedas (único lugar no código)
│     ├─ binance.ts, cambio.ts, cotacoes.ts, obter-cotacoes.ts   # busca e montagem das cotações
│     ├─ ranking.ts           # ordenação pura + leitura de ?janela=
│     ├─ formatar.ts          # moeda, %, horário em pt-BR
│     ├─ rotas.ts             # regra pura de redirecionamento + destino seguro
│     ├─ login.ts             # validação e mensagens do login (puro)
│     ├─ auth.ts              # 2ª trava: obterUsuario()
│     └─ supabase/            # config.ts (variáveis) e servidor.ts (cliente com cookies)
└─ tests/
   ├─ unit/                   # Vitest
   ├─ db/                     # Vitest + PGlite (migrações e RLS)
   └─ e2e/                    # Playwright
```

## 5. Como rodar localmente

**Pré-requisitos:** Node.js 20.12 ou mais novo, e o banco montado no Supabase (ver [supabase/COMO-USAR.md](../supabase/COMO-USAR.md)).

```powershell
npm.cmd install
copy .env.example .env.local   # e preencha (abaixo)
npm.cmd run dev                # http://localhost:3010
```

No PowerShell do Elias use `npm.cmd`/`npx.cmd`, porque o `npm.ps1` é bloqueado. A porta é a **3010**; a 3000 é de outro projeto.

**Variáveis (`.env.local`, nunca no Git):**

| Variável | Onde pegar | Usada em |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → *API URL* (terminando em `.supabase.co`, **sem** `/rest/v1`) | Login e banco |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Project Settings → API Keys → *publishable* | Login e banco (o RLS protege) |
| `SUPABASE_SERVICE_ROLE_KEY` | API Keys → *secret*. Ignora o RLS: só no servidor | Gravar cotações (reserva e cron) |
| `TELEGRAM_BOT_TOKEN` | @BotFather → `/newbot` | Alertas, resumo das 9h e o código de conexão |
| `CRON_SECRET` | texto longo aleatório (mínimo 16; o nosso tem 48) | Senha das rotas `/api/cron` e `/api/cron/alertas`. A Vercel envia sozinha no cron das 9h; no cron-job.org está no cabeçalho `Authorization: Bearer ...`. **Se trocar o valor, troque nos 3 lugares:** Vercel, `.env.local` e cron-job.org |
| `E2E_EMAIL` / `E2E_SENHA` | um dos usuários | Só os testes E2E |

## 6. Banco de dados

O detalhe completo (tabelas, regras e consultas) está em [supabase/COMO-USAR.md](../supabase/COMO-USAR.md). Resumo:

| Tabela | Guarda | Acesso (RLS) |
|---|---|---|
| `moedas` | Lista de moedas (espelho de `src/lib/moedas.ts`) | Logados leem |
| `perfis` | Nome e `chat_id` do Telegram; criado por gatilho ao criar o usuário | Cada um o seu. Os nomes de todos saem pela função `nomes_dos_usuarios()` (security definer, só id e nome, só para logados; migração `20261125000100`) |
| `operacoes` + visão `posicoes` | Compras/vendas, preço médio | Cada um as suas |
| `alertas` | Alertas de preço | Cada um os seus |
| `cotacoes_atuais`, `cotacoes_diarias` | Último preço e retrato das 9h | Logados leem; só o servidor grava |
| `especialistas` | Atalhos para perfis | Todos leem; cada um edita o seu |
| `anotacoes` | Anotações por moeda | Privada, ou de todos se `compartilhada` |

Regras no próprio banco: não deixa vender mais do que se tem, não aceita moeda fora da lista, ninguém troca o dono de um registro e visitante sem login não lê nada.

**Reserva de cotações (F1):** a cada busca bem-sucedida, `obterCotacoesDoServidor()` (`src/lib/cotacoes-servidor.ts`) grava `cotacoes_atuais` com `after()`, no máximo 1 vez por minuto, sem atrasar a tela. Se a Binance cair: usa a memória; se o servidor reiniciou, lê `cotacoes_atuais` e mostra "dados podem estar desatualizados". As gravações usam `src/lib/supabase/admin.ts` (service_role, só no servidor).

**Alertas (F6):** `verificarAlertas()` (`src/lib/alertas-servidor.ts`) roda no cron das 9h, no `/api/cron/alertas` (a cada 15 min, pelo cron-job.org) e no `after()` de cada busca boa (no máximo 1x/min). Cada alerta é marcado `disparado_em` com update condicional (`is null`) **antes** de enviar: nunca avisa duas vezes. Telegram em `src/lib/telegram.ts` (Bot API via `fetch`; erros nunca incluem a URL com o token). Sem webhook: a conexão usa `getUpdates`.

**Hoje o app usa todas as tabelas:** `perfis`, `operacoes`, `alertas`, `especialistas`, `anotacoes`, `cotacoes_atuais`, `cotacoes_diarias`, `moedas` e o Auth. Os cálculos da carteira são feitos em `src/lib/carteira.ts` com a mesma regra da visão `posicoes` (preço médio = média ponderada das compras). As outras tabelas já existem e entram nas Etapas 6 a 8.

## 7. Rotas

| Caminho | Método | O que faz | Quem acessa |
|---|---|---|---|
| `/` | GET | Painel: saudação, cotações, ranking. `?janela=4h\|24h` escolhe a aba | Logado |
| `/carteira` | GET | Resumo, posição por moeda, formulário e lista de operações | Logado |
| `registrarOperacao` (Server Action) | POST | `obterUsuario` → `validarOperacao` → insert em `operacoes` → `refresh()` | Logado (RLS: só o próprio) |
| `excluirOperacao` (Server Action) | POST | `obterUsuario` → delete por `id` (UUID validado) → `refresh()` | Logado (RLS: só o próprio) |
| `/especialistas` | GET | Especialistas (lista compartilhada) e anotações. `?moeda=SOL` filtra os dois | Logado |
| `cadastrarEspecialista` / `excluirEspecialista` | POST | Valida (`src/lib/especialistas.ts`: https obrigatório, rede detectada pelo link) e grava; excluir só o próprio (RLS; `count = 0` → "Só quem cadastrou pode excluir") | Logado |
| `criarAnotacao` / `excluirAnotacao` | POST | Grava com o preço da reserva (`cotacoes_atuais`) no campo `preco_usd_na_hora`; privada salvo se `compartilhada`. A lista mostra `variacaoDesdeAnotacao()` contra `cotacoes_atuais` e o nome do autor | Logado |
| `/alertas` | GET | Telegram (conectar, resumo liga/desliga, desconectar), novo alerta com preço atual, pendentes e disparados | Logado |
| `reativarAlerta` | POST | `disparado_em = null` no próprio alerta (RLS) → volta para Esperando | Logado |
| `criarAlerta` / `excluirAlerta` | POST | Valida (`src/lib/alertas.ts`) e grava em `alertas` (RLS: só o próprio) | Logado |
| `conectarTelegram` | POST | `getUpdates` do bot, acha o `/start <código>` (HMAC do id do usuário com o token) em conversa privada e grava `perfis.telegram_chat_id` | Logado |
| `atualizarAgora` (Server Action) | POST | Botão "Atualizar agora": `obterUsuario` → `refresh()` (a tela busca as cotações de novo) | Logado |
| `/api/cron/alertas` | GET | Alertas a cada 15 min: `contarAlertasPendentes()`; se houver algum, busca as cotações, renova `cotacoes_atuais` e chama `verificarAlertas()`. Não grava retrato nem manda resumo. Chamada pelo **cron-job.org** (conta do Elias, job "Cripto Monitor - alertas", a cada 15 min, cabeçalho `Authorization`) porque o plano Hobby da Vercel só agenda 1x por dia | Só com `Authorization: Bearer <CRON_SECRET>` |
| `/api/cron` | GET | Tarefa das 9h: busca cotações, grava `cotacoes_diarias` (retrato do dia) e `cotacoes_atuais`, confere alertas e manda o resumo no Telegram (falha do Telegram não derruba o retrato). Agenda em `vercel.json` (`0 12 * * *` UTC = 9h de Brasília; no plano Hobby pode atrasar até ~1h) | Só com `Authorization: Bearer <CRON_SECRET>` (o proxy não redireciona esta rota) |
| `/login` | GET | Tela de login. `?proximo=/caminho` volta para lá depois de entrar | Só deslogado (logado vai para `/`) |
| `entrar` (Server Action) | POST | Valida os campos, chama `signInWithPassword`, redireciona para `destinoSeguro(proximo)` | Qualquer um |
| `sair` (Server Action) | POST | `signOut({ scope: "local" })`: sai só deste aparelho | Logado |

`destinoSeguro` aceita só caminho interno: bloqueia `//site`, `https://...` e `/\site`, para o link de login não servir de ponte para site falso.

## 8. Testes

| Comando | O que roda | Quantos |
|---|---|---|
| `npm.cmd run test` | Vitest: `tests/unit` + `tests/db` (PGlite, sem internet) | 158 |
| `npm.cmd run test:e2e` | Playwright em desktop e celular, sobe o servidor sozinho; **precisa de internet e do `.env.local`**. Na 1ª rodada local, páginas novas podem estourar o tempo enquanto compilam: rode de novo | 33 |
| `npm.cmd run lint` / `npx.cmd tsc --noEmit` / `npm.cmd run build` | Qualidade e build | — |

| Arquivo | Cobre |
|---|---|
| `unit/cotacoes.test.ts` | Montagem de preço USD/BRL, variação, falhas da API, fallback |
| `unit/ranking.test.ts` | Ordem 4h/24h, negativos, empate por símbolo, `null` no fim |
| `unit/carteira.test.ts` | Preço médio, venda e lucro realizado, prejuízo, arredondamento, sem cotação, leitura de "0,5"/"1.234,56", validação do formulário, fuso de Brasília |
| `e2e/carteira.spec.ts` | Menu, validação, compra, venda sem saldo recusada pelo banco, excluir com confirmação. **Grava no Supabase real**: cada operação leva a marca `e2e-<projeto>-<hora>` na observação e é apagada no fim; desktop usa UNI e celular usa AAVE |
| `unit/alertas.test.ts` | Regra acima/abaixo, validação, mensagens e resumo (top 3), código de conexão, `/start` só em conversa privada, cliente do Telegram sem vazar o token |
| `e2e/alertas.spec.ts` | Página de alertas, validação, criar e excluir. Usa preço absurdo (987.654.321) para **nunca disparar** e não mandar mensagem real |
| `unit/especialistas.test.ts` | Detecção da rede (inclusive domínio falso parecido), https obrigatório, recusa `javascript:`, validação de especialista e anotação |
| `e2e/especialistas.spec.ts` | Cadastro (link inválido mantém o digitado), "Abrir perfil" com `target=_blank` + `noopener`, anotação vista pela moeda a partir do painel. Grava no Supabase real com marca e apaga no fim (desktop ZEC, celular AVAX) |
| `unit/atualizacao.test.ts` | Senha do cron, cron livre do proxy, conversão para o banco, reserva quando a API cai |
| `e2e/atualizacao.spec.ts` | Cron e cron dos alertas recusam sem senha (e o dos alertas responde 200 com a senha); "Atualizar agora" mantém a tela e a aba |
| `unit/rotas.test.ts` | Redirecionamento e destino seguro |
| `unit/login.test.ts` | Validação dos campos e tradução dos erros do Supabase |
| `unit/moedas.test.ts`, `unit/variacao.test.tsx` | Lista de moedas e selo verde/vermelho |
| `db/banco.test.ts` | Migrações, RLS (um não vê o outro), saldo, gatilhos |
| `e2e/login.setup.ts` | Entra uma vez e salva a sessão em `playwright/.auth/` (fora do Git) |
| `e2e/login.spec.ts` | Sem login → `/login`, destino lembrado, campos vazios, senha errada, login certo + Sair |
| `e2e/inicio.spec.ts`, `e2e/ranking.spec.ts` | Cotações na tela e ordem das abas (já logado) |

Sem `E2E_EMAIL`/`E2E_SENHA`, os testes que precisam de login são **pulados**, não falham.

## 9. Deploy

**Produção:** https://cripto-monitor-eta.vercel.app (Vercel, plano Hobby, publicado em 22/11/2026).

| Item | Valor |
|---|---|
| Repositório | `github.com/EliasQa-nascimento/cripto-monitor` (privado) |
| Branch de produção | `main`: **todo push na `main` publica sozinho** |
| Região | `gru1` (São Paulo), em `vercel.json`. A Binance bloqueia servidores dos EUA |
| Variáveis na Vercel | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET` (Production e Preview) |
| Cron | `vercel.json` → `/api/cron` às 12:00 UTC (9h de Brasília). Ver execuções em Vercel → Settings → Cron Jobs |
| Cron dos alertas | cron-job.org → `/api/cron/alertas` a cada 15 min. Ver execuções em cron-job.org → Cronjobs → History (tem que ser 200; 401 = `CRON_SECRET` errado) |
| Deployment Protection | Os endereços internos (`cripto-monitor-<hash>-eliasqa-nascimento.vercel.app`) pedem login da Vercel; o domínio público acima não |

**Publicar uma mudança:** testes verdes → merge na `main` → `git push`. Para testar o site publicado:

```powershell
$env:E2E_BASE_URL='https://cripto-monitor-eta.vercel.app'; npx.cmd playwright test
```

**Voltar atrás:** no painel da Vercel → Deployments → no deploy anterior, "Promote to Production" (ou o botão "Instant Rollback").

## 10. Decisões técnicas

| Decisão | Por quê |
|---|---|
| `data-api.binance.vision` em vez de `api.binance.com` | Dados públicos, sem chave e com menos bloqueio por região |
| Supabase Auth + RLS | Login pronto, e o isolamento entre usuários é garantido no banco, mesmo se o app tiver bug |
| Sem cadastro público | Só convidados (hoje 3), criados no painel; o sign-up está desligado. Nova pessoa: `supabase/COMO-USAR.md`, passo 3 |
| `getClaims()` em vez de `getSession()` | Valida a assinatura do token; o `getSession` confia no cookie |
| Proxy + `obterUsuario()` (duas travas) | Recomendação do Next 16: o proxy sozinho não protege Server Actions se o matcher mudar |
| `connection()` antes de cookies e Supabase | Com Cache Components, ler a hora ou a sessão fora do acesso real quebra o build ou gera "blocking-prerender" |
| Abas no cliente com `history.replaceState` | Trocar de aba não busca a Binance de novo, e a aba fica no link |
| Mensagem única "E-mail ou senha incorretos" | Não revela quais e-mails têm conta |
| `signOut({ scope: "local" })` | Sair no PC não derruba o celular |

## 11. Problemas comuns

| Erro | Causa | Solução |
|---|---|---|
| `ERR_CONNECTION_REFUSED` em `localhost:3010` | Servidor desligado | `npm.cmd run dev` |
| Todas as páginas dão erro "Faltam NEXT_PUBLIC_SUPABASE_URL..." | `.env.local` ausente ou incompleto | Preencher conforme a seção 5 |
| Login sempre falha com URL certa | URL com `/rest/v1/` no fim | Deixar só `https://xxxx.supabase.co` |
| "Date.now() while prerendering" / "blocking-prerender" | Leitura de sessão ou hora sem `connection()` antes | `await connection()` no início da função de servidor |
| E2E pula os testes logados | Falta `E2E_EMAIL`/`E2E_SENHA` | Adicionar no `.env.local` |
| Acentos viram `Ã§` | Arquivo regravado pelo `Set-Content` do PowerShell 5.1 | Editar pelo VS Code ou pelas ferramentas de edição |
| `git commit -m` corta a mensagem no PowerShell | Aspas na mensagem | `git commit -F arquivo.txt` |
| Formulário "não faz nada" ao enviar | Validação nativa do navegador (ex.: `type="url"` sem https) bloqueia em silêncio | Validar no servidor; usar `type="text"` + `inputMode` |
| Formulário se apaga quando dá erro | O React 19 limpa o form após a Server Action | A ação devolve os `campos` e o form usa `defaultValue` com eles |
| USDT a ~US$ 1,03 no fim de semana | AwesomeAPI parada desde sexta | Não é bug |
