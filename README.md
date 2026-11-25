# FORCE Dashboard

Dashboard de gestão de frota (ativos, sub-ativos, pneus e eventos) com importação de planilhas, regras ajustáveis, alertas próprios e Central de alertas.

Monorepo **pnpm + Turborepo**: `apps/api` (Hono), `apps/web` (React + Vite + Tailwind), `packages/db` (Drizzle + SQLite) e `packages/shared` (domínio e schemas Zod).

## Começando

Requisitos: Node.js 20+ e pnpm.

```bash
pnpm install
pnpm db:migrate   # cria data/force.sqlite
pnpm db:seed      # contratos iniciais
pnpm dev          # web http://localhost:5173 · API http://localhost:3001
```

Depois de um `git pull`, rode `pnpm db:migrate` de novo.

Opcional: copie `apps/api/.env.example` para `apps/api/.env` para ligar a sincronização com o Google Sheets (veja [operacao.md](docs/operacao.md)). Para limpar os dados: `pnpm db:reset` (pede confirmação).

## Documentação

| Arquivo | Assunto |
|---|---|
| [docs/arquitetura.md](docs/arquitetura.md) | Camadas, fluxo de dados, regras de ouro |
| [docs/api.md](docs/api.md) | Convenções e recursos da API |
| [docs/regras-de-negocio.md](docs/regras-de-negocio.md) | Sulco, DOT, disponibilidade, alertas, lixeira, importação |
| [docs/banco-de-dados.md](docs/banco-de-dados.md) | Tabelas e migrações |
| [docs/sincronizacao.md](docs/sincronizacao.md) | Planilha do Google, campos rígidos, itens ausentes, agendador |
| [docs/operacao.md](docs/operacao.md) | Comandos, variáveis de ambiente, backup |
| [docs/frontend.md](docs/frontend.md) | Organização, componentes, responsividade |
| [docs/contribuindo.md](docs/contribuindo.md) | Receitas, convenções, checklist |
| [docs/historico/](docs/historico/migracao-appjs.md) | Planejamento original da migração (histórico) |
