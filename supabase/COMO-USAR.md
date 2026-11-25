# Banco de dados: como montar e usar

Guia passo a passo para criar o banco do Cripto Monitor no Supabase. Leva uns 15 minutos.

## O que tem nesta pasta

| Arquivo | Para que serve |
|---|---|
| `migrations/20261122000100_estrutura.sql` | Cria as tabelas, a visão `posicoes` e as regras automáticas (gatilhos) |
| `migrations/20261122000200_seguranca_rls.sql` | Liga a segurança: cada usuário só vê o que é dele (RLS) |
| `migrations/20261122000300_seed_moedas.sql` | Cadastra as 10 moedas |
| `migrations/20261125000100_nomes_autores.sql` | Função `nomes_dos_usuarios()`: só id e nome de cada pessoa, para mostrar quem escreveu |
| `verificar.sql` | Confere se tudo foi criado direito |
| `consultas-uteis.sql` | Consultas prontas para o dia a dia (ver operações, lucro, alertas...) |

## As tabelas

| Tabela | Guarda | Quem vê |
|---|---|---|
| `moedas` | A lista de moedas monitoradas | Todos (só leitura) |
| `perfis` | Nome e `chat_id` do Telegram de cada um, criado sozinho | Cada um vê só o seu |
| `operacoes` | Compras e vendas | Cada um vê só as suas |
| `posicoes` *(visão)* | Quantidade e preço médio por moeda, calculados das operações | Cada um vê só as suas |
| `alertas` | "Avise quando BTC passar de X" | Cada um vê só os seus |
| `cotacoes_atuais` | Último preço de cada moeda (reserva para quando a API cair) | Todos (só leitura) |
| `cotacoes_diarias` | O "retrato" das 9h, um por moeda por dia | Todos (só leitura) |
| `especialistas` | Atalhos para perfis do Instagram, YouTube etc. | Todos veem; cada um edita só o que cadastrou |
| `anotacoes` | "Fulano disse X sobre o SOL" | Privada, ou de todos se marcar "compartilhada" |

**Regras que o próprio banco garante, mesmo se o app tiver bug:**
- Ninguém vende mais do que tem. Apagar uma compra que deixaria o saldo negativo também é recusado.
- Só se registra operação de moeda da lista, com quantidade e preço maiores que zero.
- Visitante sem login não lê nada.
- Só o servidor grava cotações. O usuário não consegue inventar preço.
- Link de especialista precisa começar com `https://`.

---

## Passo a passo

### 1. Criar o projeto no Supabase
1. Entre em https://supabase.com/dashboard e clique em **New project**.
2. Nome: `cripto-monitor`. Região: **South America (São Paulo)**.
3. Crie uma senha forte para o banco e **guarde no seu gerenciador de senhas**. Ela não vai para o app.
4. Espere uns 2 minutos até o projeto ficar pronto.

### 2. Rodar as 3 migrações (nesta ordem)
1. No menu da esquerda, abra **SQL Editor** e clique em **New query**.
2. Abra `migrations/20261122000100_estrutura.sql` no VS Code, copie **tudo** (Ctrl+A, Ctrl+C) e cole no editor.
3. Clique em **Run** (ou Ctrl+Enter). Tem que aparecer **"Success. No rows returned"**.
   - Se aparecer um aviso de "destructive operation" por causa dos `drop ... if exists`, pode confirmar: eles só recriam regras deste projeto.
4. Repita com `20261122000200_seguranca_rls.sql`.
5. Repita com `20261122000300_seed_moedas.sql`.
6. Repita com `20261125000100_nomes_autores.sql` (mostra o nome de quem escreveu cada anotação, sem expor o Telegram).

> Errou a ordem ou rodou duas vezes? Não tem problema: os arquivos podem ser rodados de novo. É só rodar todos outra vez, na ordem.

### 3. Criar os usuários
1. Menu **Authentication → Users → Add user → Create new user**.
2. Coloque o e-mail e uma senha, e marque **Auto Confirm User**.
3. Repita para o Carlos.
4. Em **Authentication → Sign In / Providers**, **desligue "Allow new users to sign up"**. Assim ninguém mais consegue se cadastrar.

O perfil de cada um é criado sozinho, com o nome pegando a parte do e-mail antes do `@`. Para trocar, use a consulta 2 de `consultas-uteis.sql`.

**Pessoa nova depois (ex.: a 3ª, em 24/11/2026):** repita os passos 1 e 2 só para ela, com uma **senha provisória**. Não precisa religar o cadastro público: criar pelo painel funciona com ele desligado. Mande o e-mail e a senha para a pessoa em particular; no primeiro acesso ela troca a senha em **Minha conta** e conecta o próprio Telegram em **Alertas**. A carteira e os alertas dela já nascem isolados (RLS); especialistas e anotações compartilhadas são de todos.

### 4. Conferir
Cole `verificar.sql` no SQL Editor e rode. O resultado esperado é:
- as 8 tabelas com `existe = OK` e `rls = OK`, cada uma com pelo menos 1 regra;
- 10 moedas;
- 1 perfil por pessoa cadastrada.

### 5. Ligar o app ao banco
1. Menu **Project Settings → API Keys** (ou **API**).
2. Na pasta do projeto, copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL` = **Project URL**
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = chave **anon / publishable**
   - `SUPABASE_SERVICE_ROLE_KEY` = chave **service_role / secret**. Ela ignora toda a segurança: **nunca** mande por WhatsApp, nunca coloque em print e nunca no Git.
3. O `.env.local` já está no `.gitignore`. Confira com `git status`: ele **não** pode aparecer na lista.

---

## Usando as consultas do dia a dia

Abra `consultas-uteis.sql`, copie **só o bloco** que precisa, troque `seu-email@exemplo.com` pelo e-mail de verdade e rode.

> ⚠️ **No SQL Editor você é administrador.** O RLS não se aplica ali e você enxerga os dados de todos. Por isso todas as consultas filtram por e-mail. No app, cada um continua vendo só o que é seu.

| # | Consulta | Quando usar |
|---|---|---|
| 1 | Usuários e ids | Descobrir o id de alguém |
| 2 | Mudar o nome | Nome feio vindo do e-mail |
| 3 | Operações de uma pessoa | Conferir lançamentos |
| 4 | Posição por moeda | Quantidade e preço médio |
| 5 | Lucro/prejuízo | Usa o último preço salvo |
| 6 | Lançar compra pelo SQL | Emergência (o normal é pela tela) |
| 7 | Apagar operação | Lançamento errado |
| 8 | Últimas cotações | Ver se o cron está rodando |
| 9 | Histórico das 9h | Evolução de uma moeda |
| 10 | Alertas | Ver pendentes e disparados |
| 11 | Reativar alerta | Quer ser avisado de novo |
| 12 | Gravar chat_id do Telegram | Etapa 8 |
| 13 | Especialistas e anotações | Etapa 6 |
| 14 | Desativar moeda | Tirar da lista sem perder histórico |

## Trocar uma moeda (ex.: HYPER → HYPE)
1. Em `src/lib/moedas.ts`, troque a linha da moeda.
2. No SQL Editor:
   ```sql
   insert into public.moedas (simbolo, nome, par) values ('HYPE', 'Hyperliquid', 'HYPEUSDT');
   update public.moedas set ativa = false where simbolo = 'HYPER';
   ```
3. Atualize também `migrations/20261122000300_seed_moedas.sql`, para o arquivo continuar batendo com a realidade. O teste `npm.cmd run test` avisa se a lista do arquivo e a do código ficarem diferentes.

## Testes automáticos do banco
`npm.cmd run test` roda as migrações num Postgres de mentira, dentro do computador (PGlite), e confere as regras: um não vê os dados do outro, não dá para vender sem saldo, visitante não lê nada, e assim por diante. Não precisa de internet nem de conta no Supabase.

## Problemas comuns

| Mensagem | O que fazer |
|---|---|
| `relation "public.moedas" does not exist` | Você pulou o arquivo 100. Rode os 3 na ordem. |
| `Saldo insuficiente de ETH...` | É de propósito: a venda é maior que o saldo. Confira as compras. |
| `violates foreign key constraint ... moedas` | A moeda não está na tabela `moedas`. Rode o arquivo 300. |
| `new row violates row-level security policy` | O app tentou gravar em nome de outro usuário ou sem login. |
| O app não mostra nada, mas o SQL Editor mostra | É o RLS funcionando: confira se você fez login no app. |
