# Arquitetura

Para quem vai manter o sistema. Visão de camadas e fluxo; detalhes ficam no código.

## Monorepo (pnpm + Turborepo)

| Pacote | Caminho | Responsabilidade |
|---|---|---|
| `@force/api` | `apps/api` | API REST (Hono) |
| `@force/web` | `apps/web` | SPA (React 19, Vite, Tailwind 4, TanStack Query) |
| `@force/db` | `packages/db` | Schema Drizzle, migrações, conexão SQLite |
| `@force/shared` | `packages/shared` | Domínio puro + schemas Zod, usados por API e web |

## Fluxo de dados

```
SQLite (data/force.sqlite)
  → @force/db (schema + client)
    → apps/api/src/modules/<recurso>/  (routes → service)
      → HTTP
        → apps/web/src/lib/api  (client, mutations genéricas)
          → features/<recurso>/hooks  (TanStack Query; tipos e chamadas do recurso)
            → páginas e componentes
```

`@force/shared` é importado por API **e** web diretamente (não passa pelo db).

## Regras de ouro

1. **Regra de negócio pura vai para `packages/shared/src/domain`** (sem I/O, sem React, sem Hono). API e tela têm de dar o mesmo resultado.
2. **Rota é fina**: valida entrada (Zod) e chama o service. Regras e queries ficam em `<recurso>.service.ts`.
3. **Erros de negócio** usam `AppError` (`apps/api/src/shared/errors.ts`).
4. **Exclusão é lógica** (coluna `excluido_em`); a Lixeira restaura.
5. **Migrações já aplicadas nunca são editadas**; crie uma nova (veja [banco-de-dados.md](banco-de-dados.md)).
6. **Nada de limite fixo no código**: sulco, DOT, prazos e backup vêm de Configurações → Regras (padrões em `shared/domain/configuracoes.ts`).

## Mapa rápido

| Quero mexer em… | Arquivo |
|---|---|
| Tabelas | `packages/db/src/schema.ts` |
| Regras de pneu/sulco/DOT | `packages/shared/src/domain/pneu-limites.ts`, `pneu.ts` |
| Regras ajustáveis | `packages/shared/src/domain/configuracoes.ts` |
| Alertas (campos, avaliação, mensagem) | `packages/shared/src/domain/alertas.ts` |
| Central de alertas, baixas | `apps/api/src/modules/alertas/` (`avaliacao.ts`; `alertas.service.ts` é a fachada) |
| Importação de planilha | `packages/shared/src/imports/aliases.ts`, `apps/api/src/modules/imports/` |
| Sincronização (campos rígidos, ausentes, agendador) | `apps/api/src/modules/sincronizacao/`, `modules/imports/google-sheets.ts` ([sincronizacao.md](sincronizacao.md)) |
| Rotas montadas | `apps/api/src/app.ts` |
| Telas | `apps/web/src/features/<recurso>/` |

Como adicionar um recurso, campo ou alerta: [contribuindo.md](contribuindo.md).
