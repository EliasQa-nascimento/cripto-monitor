# Cripto Monitor — PROJETO.md

> Status: **em andamento**. Etapas 1 a 9 do MVP concluídas e **publicadas** em 22/11/2026: https://cripto-monitor-eta.vercel.app Veja o andamento na seção 11.

---

## 1. Visão

Um mini sistema web para **poucas pessoas convidadas** (Elias, Carlos e a esposa do Carlos) acompanharem uma lista fixa de criptomoedas: ver quais mais subiram em 4h e 24h, em dólar e real, registrar as próprias compras e vendas e receber alertas de preço no celular.

> ⚠️ O sistema **só consulta e mostra** informações. Ele não compra, não vende e não se conecta a corretoras (não pede senha nem chave de API de corretora).
> Os números exibidos são **informativos e não são recomendação de investimento**.

## 2. Público

| Item | Detalhe |
|---|---|
| Usuários | 3 pessoas convidadas (Elias, Carlos e a esposa do Carlos; a 3ª entrou em 24/11/2026), cada uma com seu login |
| Perfil de investidor | Arrojado |
| Uso | Celular e computador (layout responsivo) |
| Futuro | Talvez abrir como produto para outras pessoas (fora do escopo agora) |
| Necessidades | Leitura rápida: números grandes, verde para alta, vermelho para queda, e o valor sempre visível em USD **e** BRL |

## 3. Moedas monitoradas

| # | Moeda | Par na Binance | Observação |
|---|---|---|---|
| 1 | BTC | BTCUSDT | |
| 2 | ETH | ETHUSDT | |
| 3 | SOL | SOLUSDT | |
| 4 | AAVE | AAVEUSDT | |
| 5 | BNB | BNBUSDT | |
| 6 | AVAX | AVAXUSDT | Apareceu 2x na lista do Carlos |
| 7 | ZEC | ZECUSDT | |
| 8 | HYPE | HYPEUSDT | Hyperliquid. Confirmada em 22/11/2026, no lugar da HYPER (Hyperlane) |
| 9 | UNI | UNIUSDT | |
| 10 | ? | — | **A confirmar:** o AVAX repetido era para ser outra moeda? |
| + | USDT | USDTBRL | Mantida a pedido do Carlos; fica sempre perto de US$ 1 |

A lista deve ficar **num único arquivo de configuração** (`src/lib/moedas.ts`), para trocar uma moeda sem mexer no resto.

## 4. Funcionalidades do MVP (com critérios de aceite)

### F1 — Cotações em USD e BRL
- **Dado** que estou logado, **quando** abro a tela inicial, **então** vejo cada moeda da lista com o preço em USD e em BRL e a variação % em 4h e em 24h.
- **Dado** que a variação é positiva, **então** ela aparece em verde com "▲"; se for negativa, aparece em vermelho com "▼".
- **Dado** que a API está fora do ar, **quando** abro a tela, **então** vejo os últimos dados salvos, o horário deles e um aviso "dados podem estar desatualizados".

### F2 — Ranking "mais valorizadas"
- **Dado** que estou na aba "4h", **quando** a tela carrega, **então** as moedas aparecem ordenadas da maior para a menor alta % nas últimas 4 horas.
- **Dado** que troco para a aba "24h", **então** a ordem passa a usar a variação de 24 horas.

### F3 — Login (só convidados)
- **Dado** que não estou logado, **quando** acesso qualquer página, **então** sou levado à tela de login.
- **Dado** que entro com e-mail e senha válidos, **então** vejo o painel.
- **Dado** que sou o usuário A, **então** nunca vejo operações ou alertas do usuário B (garantido no banco por RLS).
- Não existe cadastro público: os usuários são criados manualmente no painel do Supabase.

### F4 — Carteira (registro de operações)
- **Dado** que estou logado, **quando** registro uma operação (moeda, compra/venda, quantidade, preço pago em USD, data), **então** ela aparece na minha lista de operações.
- **Dado** que tenho compras registradas, **então** vejo por moeda: quantidade total, preço médio, valor atual (USD e BRL) e lucro/prejuízo em valor e em %.
- **Dado** que registrei uma operação errada, **quando** clico em excluir e confirmo, **então** ela some e os totais são recalculados.
- **Dado** que tento vender mais do que tenho, **então** vejo uma mensagem de erro e nada é salvo.

### F5 — Atualização diária às 9h e sob demanda
- **Dado** que são 9h (horário de Brasília), **então** o sistema busca as cotações sozinho e salva um "retrato" do dia.
- **Dado** que clico em "Atualizar agora", **então** as cotações são buscadas na hora e a tela mostra o novo horário de atualização.

### F6 — Alertas de preço no Telegram
- **Dado** que criei um alerta "BTC acima de US$ X", **quando** uma verificação encontra o preço acima de X, **então** recebo uma mensagem no Telegram e o alerta fica marcado como "disparado" (não repete).
- **Dado** que criei um alerta "abaixo de", **então** vale a mesma regra com o preço abaixo do valor.
- **Dado** que é 9h, **então** cada usuário recebe no Telegram um **resumo diário**: top 3 altas e top 3 quedas de 24h.

## 5. Fora do escopo (por enquanto)

- Pontuação "vale a pena olhar" (tendência, volatilidade, volume, ATH, ranking). Os critérios ainda vão ser definidos por Elias e Carlos e o recurso entra na Etapa 10.
- Análise por IA dos dados.
- Cadastro aberto e uso por outras pessoas (produto).
- Conexão com corretoras, compra e venda automáticas.
- Moedas fiduciárias (euro, franco etc.) além de USD/BRL.
- Gráficos históricos detalhados (pode entrar depois).
- App nativo (o site responsivo já funciona no celular).

## 6. Stack

| Camada | Escolha | Analogia Java/testes |
|---|---|---|
| Framework | Next.js (App Router) + React + TypeScript | estrutura pronta, tipo Spring Boot |
| Estilo | Tailwind CSS + skill `layout-3d` | — |
| Banco e login | Supabase (Postgres + Auth + RLS) | banco + Spring Security prontos |
| Cotações | API pública da Binance (sem chave): `/api/v3/ticker` com `windowSize=4h` e `/api/v3/ticker/24hr` | endpoint REST de consulta |
| Câmbio USD→BRL | AwesomeAPI (`/json/last/USD-BRL`) | endpoint REST de consulta |
| Agendamento 9h | Vercel Cron (`0 12 * * *` = 9h de Brasília, porque o cron usa UTC) | `@Scheduled` |
| Alertas | Bot do Telegram (Bot API) | — |
| Testes unitários | Vitest | JUnit |
| Testes E2E | Playwright | Selenium |
| Deploy | Vercel | — |
| Porta local | **3010** (`next dev -p 3010`), porque a 3000 é do Josema e do Rotina | — |

No PowerShell do Elias, usar `npm.cmd` (o `npm.ps1` é bloqueado).

### Variáveis de ambiente (`.env.local`, nunca no Git; modelo em `.env.example`)

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # só no servidor (cron)
TELEGRAM_BOT_TOKEN=
CRON_SECRET=                    # protege a rota do cron
E2E_EMAIL=                      # só para os testes E2E com login
E2E_SENHA=
```

## 7. Estrutura de pastas prevista

```
cripto-monitor/
├─ PROJETO.md
├─ README.md
├─ .env.example
├─ vercel.json                 # agenda do cron
├─ supabase/
│  └─ migrations/              # tabelas: operacoes, alertas, cotacoes_diarias, perfis (chat_id do Telegram)
├─ src/
│  ├─ app/
│  │  ├─ page.tsx              # painel: cotações + ranking
│  │  ├─ login/page.tsx
│  │  ├─ carteira/page.tsx
│  │  ├─ alertas/page.tsx
│  │  └─ api/
│  │     ├─ atualizar/route.ts # botão "Atualizar agora"
│  │     └─ cron/route.ts      # chamado às 9h pela Vercel
│  ├─ components/              # cartões de moeda, tabela, abas 4h/24h
│  └─ lib/
│     ├─ moedas.ts             # lista de moedas (um só lugar)
│     ├─ binance.ts            # busca cotações
│     ├─ cambio.ts             # USD → BRL
│     ├─ ranking.ts            # ordenação por variação (lógica pura, fácil de testar)
│     ├─ carteira.ts           # preço médio, lucro/prejuízo (lógica pura)
│     ├─ alertas.ts            # verifica alertas
│     ├─ telegram.ts           # envia mensagens
│     └─ supabase/             # clientes do Supabase
└─ tests/
   ├─ unit/                    # Vitest
   └─ e2e/                     # Playwright
```

## 8. Plano por etapas

Cada etapa é pequena, entregável e termina com testes passando. Fluxo: **explica → Elias aprova → executa → mostra como testar**.

| # | Etapa | Entrega | Como testar |
|---|---|---|---|
| 1 | **Esqueleto** | Projeto Next.js na porta 3010, Tailwind, Vitest e Playwright configurados, `.env.example` | `npm.cmd run dev` abre a página; 1 teste unitário e 1 E2E passando |
| 2 | **Cotações** | `binance.ts` + `cambio.ts` + tela com preço USD/BRL e variação 4h/24h | Testes unitários com a resposta da API simulada (mock); E2E vê as moedas na tela |
| 3 | **Ranking** | Abas 4h e 24h, ordenadas pela maior alta | Testes unitários de `ranking.ts` (empates, valores negativos) |
| 4 | **Login** | Supabase Auth, rotas protegidas, 2 usuários criados no painel | E2E: sem login vai para `/login`; com login vê o painel |
| 5 | **Carteira** | Tabela `operacoes` com RLS, formulário, preço médio e lucro/prejuízo | Unitários de `carteira.ts`; E2E registra compra e vê o total |
| 6 | **Especialistas e anotações** | Tela "Especialistas" com atalhos para os perfis (Instagram etc.) e as moedas que cada um comenta; anotações por moeda ("Fulano disse X sobre SOL em tal dia"). **Sem puxar posts do Instagram** (a API não permite e raspar viola as regras). Tabelas `especialistas` e `anotacoes` já criadas na migração do banco | E2E: cadastrar especialista, abrir o link; criar anotação e vê-la na moeda |
| 7 | **Atualização 9h + botão** | Tabela `cotacoes_diarias`, rota de cron protegida por `CRON_SECRET`, botão "Atualizar agora" | Chamar a rota manualmente e conferir o registro salvo |
| 8 | **Alertas no Telegram** | Bot criado, vínculo do `chat_id`, tela de alertas, resumo diário | Criar um alerta já "vencido" e ver a mensagem chegar |
| 9 | **Publicar** | Deploy na Vercel (skill `deploy`), variáveis configuradas, cron ativo | Abrir a URL no celular, fazer login, esperar o resumo das 9h |
| 10 | **(Depois) Pontuação** | Pontuação "vale a pena olhar" com os critérios combinados | Definir junto com Elias e Carlos antes de começar |

Ao fim das etapas grandes (4, 5, 8 e 9), rodar a skill `docs`. Antes do deploy, rodar a skill `seguranca`.

> **Banco de dados:** todas as tabelas (inclusive as das etapas 5 a 8) já foram escritas de uma vez em `supabase/migrations/`. O passo a passo para rodá-las está em `supabase/COMO-USAR.md`.

## 9. Riscos

| Risco | Impacto | Como lidar |
|---|---|---|
| **Binance bloqueia acessos dos EUA** (erro 451), e os servidores padrão da Vercel ficam nos EUA | Cotações não carregam em produção | Usar o endereço de dados públicos `data-api.binance.vision` e/ou fixar a região da função em São Paulo (`gru1`). Testar isso já na Etapa 2. |
| **Cron grátis da Vercel roda só 1x por dia** e pode atrasar até ~1h | Alertas de preço só são verificados às 9h e quando alguém clica em "Atualizar agora", ou seja, não são em tempo real | Aceitar no MVP **ou** usar um agendador externo grátis (ex.: cron-job.org) chamando a rota a cada 15 min. **Decidir na Etapa 7.** |
| ~~HYPER/HYPE pode não ter par na Binance~~ | — | Resolvido: HYPEUSDT existe em `data-api.binance.vision` (~US$ 24 mi/24h em 22/11/2026) |
| Limite de requisições das APIs | Erro temporário | Buscar todas as moedas numa chamada só e guardar o último resultado no banco |
| Dados financeiros pessoais (carteira) | Vazamento | RLS no Supabase, sem cadastro público, chaves só em `.env.local`/Vercel |
| Virar produto para terceiros | Pode configurar recomendação de investimento (regulada pela CVM) | Manter os números como "informativos" com aviso visível; revisar a parte jurídica antes de abrir |

## 10. Pendências a confirmar com o Carlos

1. ~~HYPER ou HYPE?~~ **Resolvido (22/11/2026):** HYPE (Hyperliquid).
2. O AVAX apareceu duas vezes: qual é a 10ª moeda?
3. ~~Telegram está ok?~~ **Resolvido (22/11/2026):** ok, resumo chegando no Telegram do Elias.
4. Critérios da pontuação "vale a pena olhar" (pergunta 9), só para a Etapa 10.
5. Quais especialistas entram na lista inicial (Etapa 6)?

## 11. Andamento

| Etapa | Situação |
|---|---|
| 1 — Esqueleto | ✅ Concluída (22/11/2026) |
| 2 — Cotações | ✅ Concluída (22/11/2026). Fallback F1 só em memória por enquanto; persistir em `cotacoes_atuais` na Etapa 7 |
| 3 — Ranking | ✅ Concluída (22/11/2026). Abas 4h/24h, aba guardada na URL (`?janela=`) |
| 4 — Login | ✅ Concluída (22/11/2026). Proxy + 2ª trava no servidor, `/login`, "Olá, nome", Sair só do aparelho. Manuais em `docs/` |
| 5 — Carteira | ✅ Concluída (22/11/2026). `/carteira`, `src/lib/carteira.ts`, venda sem saldo barrada pelo banco |
| 6 — Especialistas e anotações | ✅ Concluída (22/11/2026). `/especialistas`, filtro por moeda, link no cartão do painel |
| 7 — Atualização 9h + botão | ✅ Concluída (22/11/2026). `/api/cron` com `CRON_SECRET`, retrato em `cotacoes_diarias`, reserva em `cotacoes_atuais` (fallback F1 persistente), botão "Atualizar agora" |
| 8 — Alertas no Telegram | ✅ Concluída (22/11/2026). `/alertas`, conexão via link do bot, verificação no cron + `after()`, resumo das 9h. Decisão da Etapa 7 sobre o cron: aceitar 1x/dia (Hobby) + verificação no uso do app |
| 9 — Publicar (antecipada) | 🟡 1º deploy feito em 22/11/2026 (Vercel, região `gru1`, 19/19 E2E em produção). Cron configurado em `vercel.json` (Etapa 7). Decisão do Elias: publicar já o que existe e subir as próximas etapas uma a uma |
| Banco (todas as etapas) | ✅ SQL testado (PGlite) e rodado no Supabase (projeto `cripto-monitor`, São Paulo) em 22/11/2026 |
