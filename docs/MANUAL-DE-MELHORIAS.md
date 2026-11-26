# Manual de Melhorias — Cripto Monitor

> Última atualização: **25/11/2026**
> Versão atual: MVP completo (Etapas 1 a 9) + melhorias de 22 a 25/11/2026, para 3 pessoas convidadas. Publicado em https://cripto-monitor-eta.vercel.app.

## Bugs conhecidos

| Descrição | Gravidade | Como reproduzir |
|---|---|---|
| Nenhum bug conhecido no momento | — | — |

Comportamento esperado que parece bug: o USDT fica a ~US$ 1,03 no fim de semana porque a AwesomeAPI para na sexta.

## Melhorias sugeridas

| # | Melhoria | Benefício | Esforço (P/M/G) | Prioridade |
|---|---|---|---|---|
| 1 | Confirmar a 10ª moeda com o Carlos (HYPE já confirmada em 22/11/2026) | Lista certa | P | Alta |
| 2 | Cadastrar o endereço publicado no Supabase (Authentication → URL Configuration → Site URL) | Necessário para e-mails de "esqueci a senha" (melhoria 3) | P | Média |
| 3 | "Esqueci minha senha" na tela de login (a troca com login já existe em "Minha conta", desde 22/11/2026). Precisa de SMTP próprio (ex.: Resend): o e-mail grátis do Supabase só envia para membros da equipe do projeto | Não depender do Elias quando alguém esquecer a senha | M | Média |
| 4 | ✅ Feito em 25/11/2026: setas, Home e End trocam a aba 4h/24h (padrão de tablist) | Acessibilidade | P | — |
| 5 | Gráfico com o histórico das 9h (`cotacoes_diarias`) | Ver a evolução de cada moeda | M | Baixa |
| 7 | ✅ Feito em 25/11/2026: "👥 de Carlos" / "cadastrado por Carlos", pela função `nomes_dos_usuarios()` (só id e nome; o Telegram continua escondido) | Mais claro | P | — |
| 8 | ✅ Feito em 25/11/2026: "▲ +12,00% desde a anotação" em cada anotação com preço da hora | Avaliar especialistas | P | — |
| 9 | ✅ Feito em 24/11/2026: alertas a cada 15 min (cron-job.org chamando `/api/cron/alertas`) | Alertas mais perto do tempo real | P | — |
| 10 | ✅ Feito em 25/11/2026: botão "↺ Reativar" nos alertas disparados | Não precisar criar de novo | P | — |
| 6 | Guardar a cotação em cache por alguns segundos. **Adiado em 25/11/2026:** com 3 pessoas o ganho é mínimo, a memória da Vercel não é compartilhada entre instâncias e o cache atrapalharia o "Atualizar agora" (teria que ser ignorado nele). Rever se o app crescer | Menos chamadas à Binance quando vários abrem ao mesmo tempo | P | Baixa |
| 11 | ~~Medidor "Medo e Ganância" no Início~~ **Feito em 22/11/2026** (alternative.me) | Termômetro do mercado, como nos apps de corretora | M | — |
| 12 | ~~Mini gráfico de 24h em cada moeda e no resumo da carteira~~ **Feito em 22/11/2026** (klines 1h da Binance; USDT fica sem, pois o par é em reais) | Ver a tendência sem abrir outro app | M | — |

## Dívida técnica

- **Testes E2E dependem de internet e do Supabase real:** o teste "senha errada" faz uma tentativa real de login; rodar muitas vezes seguidas pode cair no limite de tentativas do Supabase.
- **`.env.example` e PROJETO.md** listam variáveis de etapas futuras (Telegram e cron) que ainda não são usadas.
- **README** era o padrão do create-next-app até esta versão (agora aponta para os manuais).

## Ideias futuras

Já no plano ([PROJETO.md](../PROJETO.md), seção 8):
- Etapa 5: carteira (compras, vendas, preço médio, lucro/prejuízo);
- Etapa 6: especialistas e anotações por moeda;
- Etapa 7: atualização às 9h e botão "Atualizar agora";
- Etapa 8: alertas e resumo diário no Telegram;
- Etapa 9: publicar;
- Etapa 10: pontuação "vale a pena olhar".

Fora do plano por enquanto: gráficos históricos e abrir para outros usuários (exige revisão jurídica sobre recomendação de investimento).

## Segurança e desempenho

- ✅ Duas travas de login (proxy + servidor) e RLS no banco. O isolamento entre as pessoas (inclusive com 3) é testado em `tests/db/banco.test.ts`.
- ✅ Cadastro público desligado no Supabase; mensagem de erro de login que não revela e-mails; redirecionamento pós-login só para caminhos internos.
- ✅ `.env.local` e a sessão salva dos testes (`playwright/.auth/`) estão no `.gitignore`.
- ⚠️ `SUPABASE_SERVICE_ROLE_KEY` ignora o RLS: usada só em `src/lib/supabase/admin.ts`, protegido por `server-only`, e só para gravar cotações.
- ✅ Rota `/api/cron` protegida por `CRON_SECRET` (48 caracteres, comparação em tempo constante).
- ✅ Revisão de segurança antes do 1º deploy (22/11/2026): nenhum segredo no código nem no histórico do Git, 0 vulnerabilidades no `npm audit`, sem `dangerouslySetInnerHTML`, logs sem dados pessoais.
- ✅ Cabeçalhos de segurança em `next.config.ts`: CSP parcial (`frame-ancestors 'none'`, `base-uri`, `form-action`, `object-src`), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS.
- ✅ Região da Vercel fixada em São Paulo (`gru1`, em `vercel.json`), porque a Binance bloqueia os EUA.
- ⚠️ CSP completa (com `script-src` e nonce) ainda não: exige renderização com nonce no Next. Avaliar quando o app crescer.
- ⚠️ LGPD: o usuário ainda não consegue apagar os próprios dados pela tela (hoje só pelo painel do Supabase). Aceitável com poucas pessoas conhecidas (hoje 3); obrigatório se abrir para outras pessoas.
- Desempenho: cada abertura do painel faz 3 chamadas externas (Binance 4h, Binance 24h, câmbio) em paralelo, ~1–2 s.

## Histórico

| Data | O que mudou |
|---|---|
| 22/11/2026 | Etapa 1: esqueleto (Next.js na porta 3010, Vitest, Playwright) |
| 22/11/2026 | Banco completo no Supabase (9 objetos, RLS, gatilhos) com guia `COMO-USAR.md` |
| 22/11/2026 | Etapa 2: cotações em USD/BRL com variação 4h/24h |
| 22/11/2026 | Etapa 3: ranking com abas 4h/24h guardadas no link |
| 22/11/2026 | Etapa 4: login (Supabase Auth), "Olá, nome", Sair só do aparelho atual |
| 22/11/2026 | Corrigido o aviso "Date.now() while prerendering" na saudação |
| 22/11/2026 | Revisão de segurança, cabeçalhos de segurança e região São Paulo |
| 22/11/2026 | Branches juntados na `main`, repositório privado no GitHub e **1º deploy na Vercel**: 19/19 E2E passando em produção |
| 22/11/2026 | Etapa 8: alertas de preço e resumo das 9h no Telegram, conexão pelo link do bot |
| 22/11/2026 | Etapa 6: especialistas (atalhos compartilhados) e anotações por moeda (privadas ou compartilhadas, com preço da hora); link "Anotações" no cartão do painel |
| 22/11/2026 | Etapa 7: botão "Atualizar agora", cron das 9h com retrato diário e reserva de cotações no banco (corrige o bug do aviso "desatualizado" só em memória) |
| 22/11/2026 | Etapa 5: carteira (registrar compra/venda, preço médio, lucro realizado e não realizado, excluir com confirmação) e menu Painel/Carteira |
| 25/11/2026 | Itens 4, 7, 8 e 10: setas nas abas do ranking, nome de quem escreveu, "% desde a anotação" e "Reativar" alerta. Migração `20261125000100_nomes_autores.sql` |
| 24/11/2026 | Alertas conferidos a cada 15 min (cron-job.org + `/api/cron/alertas`); app preparado para uma 3ª pessoa (textos, teste do banco com 3, guia de cadastro) |
