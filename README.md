# FORCE Dashboard

Dashboard de gestão de frota: ativos, sub-ativos, pneus e eventos, com importação e sincronização de planilhas, regras ajustáveis, alertas próprios, login com perfis e trilha de auditoria.

Monorepo **pnpm + Turborepo**:

| Pacote | O que é |
|---|---|
| `apps/api` | API REST (Hono) |
| `apps/web` | Interface (React 19, Vite, Tailwind 4) |
| `packages/db` | Schema, migrações e conexão (Drizzle + SQLite) |
| `packages/shared` | Regras de negócio e schemas, usados por API e web |

## Começando

Requisitos: Node.js 20+ e pnpm.

```bash
pnpm install
pnpm db:migrate     # cria data/force.sqlite
pnpm db:seed        # contratos iniciais
pnpm usuario:criar  # primeiro administrador
pnpm dev            # web http://localhost:5173 · API http://localhost:3001
```

Depois de um `git pull`, rode `pnpm db:migrate` de novo. Passo a passo com o que esperar em cada etapa: [primeiros passos](docs/tutorial/primeiros-passos.md).

Antes de abrir um commit: `pnpm typecheck && pnpm test && pnpm lint`.

## Documentação

Tudo em [`docs/`](docs/README.md), organizado por tipo:

| Preciso… | Vá para |
|---|---|
| Rodar pela primeira vez | [tutorial/](docs/tutorial/primeiros-passos.md) |
| Fazer uma tarefa (backup, produção, Google, contribuir) | [guias/](docs/guias/operacao.md) |
| Consultar rotas, tabelas, variáveis, regras | [referencia/](docs/referencia/api.md) |
| Entender a arquitetura, a sincronização e o acesso | [explicacao/](docs/explicacao/arquitetura.md) |
| Saber por que uma escolha foi feita | [decisoes/](docs/decisoes/README.md) |
