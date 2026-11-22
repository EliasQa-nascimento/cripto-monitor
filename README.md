# Cripto Monitor

Site para o Elias e o Carlos acompanharem uma lista de criptomoedas: preço em US$ e R$, variação de 4h e 24h, ranking das que mais subiram e, nas próximas versões, carteira, alertas no Telegram e resumo diário.

> Valores informativos. Não é recomendação de investimento.

## Manuais

- 📘 [Manual Técnico](docs/MANUAL-TECNICO.md): como rodar, arquitetura, banco, rotas, testes e decisões.
- 📗 [Manual do Usuário](docs/MANUAL-DO-USUARIO.md): como usar o app.
- 📙 [Manual de Melhorias](docs/MANUAL-DE-MELHORIAS.md): bugs, próximos passos e histórico.
- 🗺️ [PROJETO.md](PROJETO.md): plano completo, critérios de aceite e andamento.
- 🗄️ [supabase/COMO-USAR.md](supabase/COMO-USAR.md): como montar o banco.

## Rodar rápido

```powershell
npm.cmd install
copy .env.example .env.local   # preencher: ver Manual Técnico, seção 5
npm.cmd run dev                # http://localhost:3010
```

| Comando | Para quê |
|---|---|
| `npm.cmd run test` | Testes unitários e do banco (sem internet) |
| `npm.cmd run test:e2e` | Testes no navegador (precisa de internet e do `.env.local`) |
| `npm.cmd run lint` / `npm.cmd run build` | Qualidade e build |
