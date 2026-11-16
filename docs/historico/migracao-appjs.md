> ⚠️ **Documento histórico.** Registra o planejamento da migração do antigo `app.js` para a stack atual (React + Hono + SQLite). A migração já foi concluída e o conteúdo **não reflete o sistema de hoje** (não cobre alertas, Central de alertas nem Configurações). Para o estado atual, veja [`../arquitetura.md`](../arquitetura.md) e o [README](../../README.md).

# Documento de Migração — FORCE Dashboard

Abaixo está o documento completo, estruturado para ser salvo como `docs/MIGRATION.md` (ou similar) no repositório. Ele cobre stack, arquitetura, estrutura de pastas, responsabilidade de cada arquivo, modelo SQLite, API, roadmap por fases, convenções, testes e onboarding. Foi escrito em português e no formato "spec viva" — pode evoluir junto com o código.

---

# FORCE Dashboard — Documento de Migração

**Versão:** 1.0
**Status:** Rascunho inicial para aprovação
**Última atualização:** 2026-10-26
**Responsável:** _(preencher)_

> ⚠️ **Documento de planejamento (rascunho).** Parte do que está aqui ainda não existe no código: por exemplo, a spec OpenAPI e a página `/api/docs` (as rotas usam `Hono` simples, sem `createRoute`) e as fases de produção (autenticação, backup, deploy). Confira o código e o README da raiz antes de tomar este texto como verdade.

---

## Sumário

1. [Objetivo e escopo](#1-objetivo-e-escopo)
2. [Stack tecnológico](#2-stack-tecnológico)
3. [Arquitetura geral](#3-arquitetura-geral)
4. [Estrutura de pastas (monorepo)](#4-estrutura-de-pastas-monorepo)
5. [Responsabilidade dos arquivos](#5-responsabilidade-dos-arquivos)
6. [Modelo de dados (SQLite + Drizzle)](#6-modelo-de-dados-sqlite--drizzle)
7. [API REST (Hono + Zod OpenAPI)](#7-api-rest-hono--zod-openapi)
8. [Frontend — componentes, hooks e store](#8-frontend--componentes-hooks-e-store)
9. [Convenções e padrões](#9-convenções-e-padrões)
10. [Setup local (onboarding)](#10-setup-local-onboarding)
11. [Roadmap de migração (fases)](#11-roadmap-de-migração-fases)
12. [Estratégia de testes](#12-estratégia-de-testes)
13. [Manutenção e governança](#13-manutenção-e-governança)
14. [ADRs — decisões arquiteturais](#14-adrs--decisões-arquiteturais)

---

## 1. Objetivo e escopo

### 1.1 Objetivo

Migrar o dashboard FORCE (hoje um `app.js` vanilla com dados mockados em memória) para uma aplicação **React + Tailwind**, com **SQLite** como fonte de verdade, de forma que:

- Os dados deixem de ser hardcoded e passem a ser **persistidos e editáveis** (CRUD pela interface).
- A base deixe de depender de planilhas manuais para inclusão/remoção de ativos, sub-ativos e eventos.
- O sistema seja **manutenível por mais de uma pessoa**, com estrutura de pastas clara, arquivos com responsabilidade única e documentação viva.
- O visual e o comportamento atuais sejam **preservados** (KPIs, gráficos, heatmap, inspector, foco contextual, disponibilidade, carta com flip).

### 1.2 Escopo — dentro

- Backend com API REST documentada e SQLite como persistência.
- Frontend React consumindo a API, com a mesma UX do dashboard atual.
- Telas de CRUD para contratos, ativos, sub-ativos e eventos.
- Importação inicial de planilha (CSV) para bootstrap dos dados existentes.
- Migração incremental dos componentes visuais existentes.
- Testes unitários (funções puras) e de integração (API).
- Documentação: arquitetura, modelo de dados, convenções, onboarding.

### 1.3 Escopo — fora (por enquanto)

- Autenticação e controle de acesso por perfil (planejado como fase futura; o schema já reserva espaço).
- Deploy em nuvem (documentado em fase separada; foco inicial é rodar local/on-premise).
- Multi-tenant.
- App mobile.

### 1.4 Público-alvo do documento

- Desenvolvedores que vão implementar a migração.
- Pessoas que vão manter o sistema depois (onboarding).
- Stakeholders que precisam entender o que muda e quando.

---

## 2. Stack tecnológico

### 2.1 Decisões (e por quê)

| Camada | Escolha | Motivo |
|---|---|---|
| Monorepo | **pnpm workspaces** (+ opcional **Turborepo**) | Compartilhar tipos e schema entre front e back; cache de build. |
| Linguagem | **TypeScript** (strict) | Contratos entre camadas, refactor seguro, onboarding mais fácil. |
| Frontend | **React 18 + Vite** | SPA, build rápido, ecossistema maduro. |
| Estilo | **Tailwind CSS** + **shadcn/ui** (Radix) | Design tokens via CSS vars, componentes acessíveis (Dialog, Sheet, Toggle, Tooltip). |
| Estado de UI | **Zustand** | Filtros, item selecionado, foco — globais e simples, sem boilerplate. |
| Estado de servidor | **TanStack Query** | Cache, loading, refetch, invalidação — resolve o que hoje é `renderizarTudo()`. |
| Gráficos | **react-chartjs-2** (Chart.js) | Migração 1:1 do `app.js` atual, incluindo gauge semicircular e `datalabels`. |
| Animações | **Framer Motion** | Substitui os `setTimeout` da "carta flip" e do inspector. |
| Tabelas | **TanStack Table** | Top 7 ativos/sub-ativos + ordenação futura. |
| Datas | **date-fns** | `diasDesde`, formatação, parsing sem `new Date` manual. |
| Formulários | **react-hook-form + zod** | Validação no cliente espelhando o schema da API. |
| Backend | **Hono** | Framework HTTP leve, rápido, tipado, roda em Node/Bun/Deno; integra com `@hono/zod-openapi` para gerar docs. |
| ORM | **Drizzle ORM** | Type-safe, leve, ótimo com SQLite, migrations via `drizzle-kit`. |
| Banco | **SQLite** (arquivo local) | Zero infra, fácil backup (um arquivo), suficiente para o volume. |
| Validação | **Zod** | Compartilhado entre API (request/response) e frontend (forms). |
| Testes | **Vitest** + **Testing Library** + **Supertest** (API) | Rápido, integrado ao Vite. |
| Lint/format | **ESLint + Prettier** | Padronização entre colaboradores. |

### 2.2 Alternativas consideradas

| Necessidade | Alternativa | Motivo de não escolher (agora) |
|---|---|---|
| ORM | Prisma | Mais pesado, geração de client mais lenta; Drizzle é mais próximo do SQL. |
| ORM | Kysely | Ótimo, mas Drizzle tem melhor integração com migrations e SQLite. |
| API | tRPC | Excelente DX, mas menos portável para quem não conhece; REST+OpenAPI é mais universal. |
| API | Express | Mais verboso; Hono cobre o mesmo com Zod OpenAPI nativo. |
| Gráficos | Recharts / Tremor | Menos fiel ao gauge semicircular atual; Chart.js preserva o comportamento. |
| Banco | Postgres | Overkill para o volume; SQLite é um arquivo, backup trivial. |

### 2.3 Versões-alvo (referência)

- Node.js ≥ 20 LTS (ou Bun ≥ 1.1, se optarem por Bun)
- pnpm ≥ 9
- React 18.x, Vite 5.x
- Tailwind 3.4.x
- Drizzle ORM 0.3x, drizzle-kit 0.2x
- Hono 4.x

---

## 3. Arquitetura geral

### 3.1 Visão em camadas

```
┌──────────────────────────────────────────────────────────┐
│  apps/web  (React + Vite)                                │
│  - Páginas, componentes, store (Zustand), queries        │
│  - Consome a API REST via client tipado (fetch + zod)    │
└──────────────────────┬───────────────────────────────────┘
                       │ HTTP/JSON (REST, OpenAPI)
┌──────────────────────▼───────────────────────────────────┐
│  apps/api  (Hono)                                        │
│  - Rotas REST, validação Zod, agregações (KPIs)          │
│  - Regras de negócio (classe calculada, bloqueios)       │
└──────────────────────┬───────────────────────────────────┘
                       │ Drizzle ORM
┌──────────────────────▼───────────────────────────────────┐
│  packages/db  (schema + client + migrations)             │
│  - SQLite (arquivo local)                                │
└──────────────────────────────────────────────────────────┘

       ┌──────────────────────────────────────────┐
       │  packages/shared (tipos, domínio, zod)   │
       │  Usado por web e api                     │
       └──────────────────────────────────────────┘
```

### 3.2 Princípios

1. **Uma responsabilidade por arquivo.** Componente renderiza, hook busca, service orquestra, repository acessa o banco.
2. **Contrato único.** Zod define o formato dos dados; `z.infer` gera os tipos TypeScript usados em ambas as pontas.
3. **Derivado, não armazenado (quando possível).** KPIs, heatmap, disponibilidade e contagem de eventos são **calculados no servidor** a partir das tabelas — não existem mais "matrizes mágicas" (`dadosContrato`) no cliente.
4. **Cliente burro, servidor esperto.** O frontend não recalcula classe, bloqueio ou disponibilidade; consome endpoints de dashboard.
5. **Migração incremental.** Cada fase entrega algo funcionando; o sistema antigo pode coexistir até a fase final.

### 3.3 Fluxo de uma ação típica

**Exemplo: usuário clica em "Focar ativo VP0004".**

1. `<TopAssetsTable/>` dispara `onRowDoubleClick(item)`.
2. Store Zustand: `useFilterStore.getState().setFoco('VP0004')`.
3. Hooks dependentes (`useDashboardKpis`, `useTopSubassets`, `useAvailability`) recalculam a query key com `focoId`.
4. TanStack Query faz `GET /dashboard/kpis?foco=VP0004`, `GET /sub-assets?parent=VP0004`, `GET /dashboard/availability?foco=VP0004`.
5. API (Hono) chama `dashboard.service.ts`, que consulta via Drizzle e retorna agregados.
6. Componentes re-renderizam com os novos dados. Inspector abre via `<Sheet open={!!itemSelecionado}/>`.

---

## 4. Estrutura de pastas (monorepo)

```
force-dashboard/
├── apps/
│   ├── api/                        # Backend Hono + Drizzle + SQLite
│   │   ├── src/
│   │   │   ├── db/
│   │   │   │   ├── client.ts       # conexão SQLite + instância Drizzle
│   │   │   │   ├── schema.ts       # schema Drizzle (tabelas, relações)
│   │   │   │   ├── seed.ts         # popula dados iniciais (mocks/CSV)
│   │   │   │   └── migrations/     # migrations geradas (drizzle-kit)
│   │   │   ├── modules/
│   │   │   │   ├── contracts/
│   │   │   │   │   ├── contracts.routes.ts
│   │   │   │   │   ├── contracts.service.ts
│   │   │   │   │   └── contracts.schemas.ts
│   │   │   │   ├── assets/
│   │   │   │   │   ├── assets.routes.ts
│   │   │   │   │   ├── assets.service.ts
│   │   │   │   │   └── assets.schemas.ts
│   │   │   │   ├── sub-assets/
│   │   │   │   │   ├── sub-assets.routes.ts
│   │   │   │   │   ├── sub-assets.service.ts
│   │   │   │   │   └── sub-assets.schemas.ts
│   │   │   │   ├── events/
│   │   │   │   │   ├── events.routes.ts
│   │   │   │   │   ├── events.service.ts
│   │   │   │   │   └── events.schemas.ts
│   │   │   │   ├── dashboard/
│   │   │   │   │   ├── dashboard.routes.ts
│   │   │   │   │   ├── dashboard.service.ts   # KPIs, heatmap, disponibilidade
│   │   │   │   │   └── dashboard.schemas.ts
│   │   │   │   └── imports/
│   │   │   │       ├── imports.routes.ts      # POST /imports/csv
│   │   │   │       └── imports.service.ts     # parse + upsert
│   │   │   ├── shared/
│   │   │   │   ├── errors.ts       # AppError, HttpError, handler
│   │   │   │   ├── logger.ts       # pino
│   │   │   │   └── middleware.ts   # CORS, request-id, error handler
│   │   │   ├── app.ts              # instância Hono + registro de rotas
│   │   │   └── server.ts           # entrypoint (porta, bind)
│   │   ├── drizzle.config.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── web/                        # Frontend React + Vite + Tailwind
│       ├── src/
│       │   ├── app/
│       │   │   ├── App.tsx
│       │   │   ├── providers.tsx   # QueryClientProvider, ThemeProvider, Toaster
│       │   │   └── router.tsx
│       │   ├── features/
│       │   │   ├── dashboard/
│       │   │   │   ├── components/
│       │   │   │   │   ├── Filters.tsx
│       │   │   │   │   ├── FocusHero.tsx
│       │   │   │   │   ├── KpiGrid.tsx
│       │   │   │   │   ├── KpiCard.tsx
│       │   │   │   │   ├── ChartsGrid.tsx
│       │   │   │   │   ├── ClassesChartCard.tsx   # carta com flip
│       │   │   │   │   ├── ContractStackedChart.tsx
│       │   │   │   │   ├── ContractDonut.tsx
│       │   │   │   │   ├── ContractHeatmap.tsx
│       │   │   │   │   ├── AvailabilityGauge.tsx
│       │   │   │   │   ├── TopAssetsTable.tsx
│       │   │   │   │   ├── TopSubassetsTable.tsx
│       │   │   │   │   └── InspectorSheet.tsx
│       │   │   │   ├── hooks/
│       │   │   │   │   ├── useKpis.ts
│       │   │   │   │   ├── useClassesChart.ts
│       │   │   │   │   ├── useContractDistribution.ts
│       │   │   │   │   ├── useHeatmap.ts
│       │   │   │   │   ├── useAvailability.ts
│       │   │   │   │   └── useTopAssets.ts
│       │   │   │   └── pages/
│       │   │   │       └── DashboardPage.tsx
│       │   │   ├── assets/         # CRUD de ativos
│       │   │   │   ├── components/AssetForm.tsx
│       │   │   │   ├── hooks/useAssets.ts
│       │   │   │   └── pages/AssetsListPage.tsx
│       │   │   ├── sub-assets/
│       │   │   ├── events/
│       │   │   └── imports/
│       │   │       └── pages/ImportPage.tsx
│       │   ├── components/
│       │   │   ├── ui/             # shadcn (button, card, badge, sheet, ...)
│       │   │   └── layout/
│       │   │       ├── AppShell.tsx
│       │   │       ├── Sidebar.tsx
│       │   │       ├── Topbar.tsx
│       │   │       └── ThemeToggle.tsx
│       │   ├── lib/
│       │   │   ├── api/
│       │   │   │   ├── client.ts   # fetch wrapper tipado
│       │   │   │   └── endpoints.ts# funções por recurso (assets, events, ...)
│       │   │   ├── query-client.ts
│       │   │   ├── cn.ts
│       │   │   └── formatters.ts
│       │   ├── stores/
│       │   │   ├── filter-store.ts # filtroContrato, filtroClasse, focoId, selecionado
│       │   │   └── theme-store.ts
│       │   ├── styles/
│       │   │   └── globals.css
│       │   └── main.tsx
│       ├── index.html
│       ├── tailwind.config.ts
│       ├── vite.config.ts
│       └── package.json
│
├── packages/
│   ├── shared/                     # Tipos, domínio, zod — compartilhado
│   │   ├── src/
│   │   │   ├── domain/
│   │   │   │   ├── classes.ts      # A/B/C/D/ND, cores, labels, classeTag
│   │   │   │   ├── dates.ts        # diasDesde, classificarDias
│   │   │   │   └── availability.ts # regra: disponível = A+B+C, ND fora
│   │   │   ├── schemas/            # schemas Zod compartilhados
│   │   │   │   ├── asset.ts
│   │   │   │   ├── sub-asset.ts
│   │   │   │   ├── event.ts
│   │   │   │   ├── contract.ts
│   │   │   │   └── dashboard.ts
│   │   │   ├── types.ts            # inferências e tipos utilitários
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── db/                         # Schema Drizzle + client + migrations
│       ├── src/
│       │   ├── schema.ts
│       │   ├── client.ts
│       │   └── seed.ts
│       ├── migrations/
│       ├── drizzle.config.ts
│       └── package.json
│
├── docs/
│   ├── MIGRATION.md                # este documento
│   ├── ARCHITECTURE.md
│   ├── DATA-MODEL.md
│   ├── CONVENTIONS.md
│   └── ONBOARDING.md
│
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── .editorconfig
├── .gitignore
└── README.md
```

> **Nota:** `packages/db` pode ficar dentro de `apps/api` se o time preferir simplicidade. Separá-lo permite que scripts de migração/seed e futuras ferramentas CLI reutilizem sem depender do app HTTP.

---

## 5. Responsabilidade dos arquivos

### 5.1 `packages/shared` — domínio puro

| Arquivo | Responsabilidade | Não faz |
|---|---|---|
| `domain/classes.ts` | Enum de classes (`A`, `B`, `C`, `D`, `ND`), mapa de cores, `labels`, helper `classeTag(classe)` (usado em contexto de KPI). | Não acessa rede nem renderiza. |
| `domain/dates.ts` | `diasDesde(data, hoje?)`, `classificarDias(dias)` (`grave` ≥180, `medio` ≥60). | Não formata para locale — isso é do frontend. |
| `domain/availability.ts` | Regra de negócio: `disponivel = A+B+C`, `indisponivel = D`, `ND` fora do total. Função pura recebendo agregados. | Não consulta banco. |
| `schemas/*.ts` | Schemas Zod de request/response por recurso. Fonte única dos tipos. | Não tem lógica de negócio. |
| `types.ts` | `z.infer<...>` reexportados + tipos auxiliares. | — |

### 5.2 `packages/db` — persistência

| Arquivo | Responsabilidade |
|---|---|
| `src/schema.ts` | Definição Drizzle de todas as tabelas, colunas, índices e relações. |
| `src/client.ts` | Abre SQLite (`better-sqlite3`), aplica PRAGMAs (`journal_mode=WAL`, `foreign_keys=ON`), instancia `drizzle`. |
| `src/seed.ts` | Insere contratos, ativos, sub-ativos e eventos iniciais. Idempotente (usa `onConflictDoNothing` ou upsert por `code`). |
| `migrations/` | Geradas por `drizzle-kit generate`; nunca editadas à mão. |
| `drizzle.config.ts` | Aponta para `schema.ts` e para o arquivo `sqlite.db`. |

### 5.3 `apps/api` — HTTP e regras de negócio

| Arquivo | Responsabilidade |
|---|---|
| `app.ts` | Cria instância Hono, registra middlewares (CORS, logger, error handler) e monta rotas em `/api/*`. Não abre porta. |
| `server.ts` | Lê `PORT`, chama `app.fetch` via `@hono/node-server`, loga URL. Único lugar que "sobe" o servidor. |
| `shared/errors.ts` | `AppError` (código + status + mensagem), `notFound`, `badRequest`. |
| `shared/logger.ts` | Pino configurado (JSON em prod, pretty em dev). |
| `shared/middleware.ts` | `cors`, `requestId`, `onError` que traduz `AppError` para JSON padrão. |
| `modules/*/*.routes.ts` | Define endpoints, valida com `zValidator`, chama service. **Sem SQL.** |
| `modules/*/*.service.ts` | Regras de negócio e orquestração de queries. **Sem HTTP.** |
| `modules/*/*.schemas.ts` | Reexporta schemas do `@force/shared` quando for input; define schemas de response específicos da API (ex.: agregados). |
| `modules/dashboard/dashboard.service.ts` | Calcula KPIs, heatmap por contrato, distribuição por classe, disponibilidade. Recebe filtros (`contrato`, `classe`, `foco`). |
| `modules/imports/imports.service.ts` | Parse de CSV, normalização, upsert em transação. |

### 5.4 `apps/web` — UI

| Arquivo | Responsabilidade |
|---|---|
| `app/App.tsx` | Shell: `AppShell`, `Router`, `Providers`. |
| `app/providers.tsx` | `QueryClientProvider`, `ThemeProvider`, `Toaster` (sonner), `ErrorBoundary`. |
| `app/router.tsx` | Rotas: `/` (dashboard), `/ativos`, `/sub-ativos`, `/eventos`, `/importar`. |
| `layout/*` | Sidebar, Topbar, `ThemeToggle`. Estrutura visual, sem lógica de dados. |
| `features/dashboard/components/*` | Componentes de apresentação. Recebem props prontas; não chamam API diretamente. |
| `features/dashboard/hooks/*` | `useQuery` por agregado. Ex.: `useKpis({ contrato, classe, foco })`. |
| `features/*/pages/*` | Compõem hooks + componentes. Único nível que decide loading/erro/vazio. |
| `stores/filter-store.ts` | Zustand: `contrato`, `classe`, `focoId`, `itemSelecionado`, ações (`setContrato`, `limpar`, `setFoco`, `sairDoFoco`). |
| `lib/api/client.ts` | `fetch` tipado, base URL, parse JSON, lança `ApiError`. |
| `lib/api/endpoints.ts` | Funções por recurso: `getAssets(params)`, `createEvent(body)`, etc. Todas tipadas com Zod. |
| `lib/query-client.ts` | Configuração do TanStack Query (staleTime, retry, refetchOnWindowFocus). |
| `lib/formatters.ts` | Datas, números, percentuais. |
| `styles/globals.css` | Diretivas Tailwind + variáveis CSS (`--accent`, `--A`, `--B`, `--C`, `--D`, `--ND`). |

### 5.5 Regra de ouro

> **Um arquivo deve caber na cabeça de quem abre pela primeira vez.** Se um `.tsx` passa de ~150 linhas ou mistura busca + transformação + renderização, dividir.

---

## 6. Modelo de dados (SQLite + Drizzle)

### 6.1 Diagrama textual

```
contracts 1 ──── * assets 1 ──── * sub_assets
                      │                 │
                      └──── * events * ─┘
                    (entity_type + entity_id)
```

### 6.2 Schema Drizzle (referência)

```ts
// packages/db/src/schema.ts
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const contracts = sqliteTable('contracts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),        // 'SPS', 'BNB', ...
  name: text('name').notNull(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const assets = sqliteTable('assets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),        // 'VP0004'
  plate: text('plate'),                         // 'FVZ-2A24'
  contractId: integer('contract_id').notNull().references(() => contracts.id),
  class: text('class', { enum: ['A', 'B', 'C', 'D', 'ND'] }).notNull(),
  classCalculated: text('class_calculated', { enum: ['A', 'B', 'C', 'D', 'ND'] }),
  recommendation: text('recommendation'),
  blocked: integer('blocked', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxContract: index('idx_assets_contract').on(t.contractId),
  idxClass: index('idx_assets_class').on(t.class),
}));

export const subAssets = sqliteTable('sub_assets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  code: text('code').notNull().unique(),        // 'SAP0016'
  parentAssetId: integer('parent_asset_id').notNull().references(() => assets.id, { onDelete: 'cascade' }),
  class: text('class', { enum: ['A', 'B', 'C', 'D', 'ND'] }).notNull(),
  classCalculated: text('class_calculated', { enum: ['A', 'B', 'C', 'D', 'ND'] }),
  recommendation: text('recommendation'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxParent: index('idx_sub_assets_parent').on(t.parentAssetId),
}));

export const events = sqliteTable('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entityType: text('entity_type', { enum: ['asset', 'sub_asset'] }).notNull(),
  entityId: integer('entity_id').notNull(),
  type: text('type').notNull(),                 // 'Avaria' | 'Vistoria' | 'Manutenção corretiva'
  eventDate: text('event_date').notNull(),      // 'YYYY-MM-DD'
  description: text('description').notNull(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxEntity: index('idx_events_entity').on(t.entityType, t.entityId),
  idxDate: index('idx_events_date').on(t.eventDate),
}));
```

### 6.3 Notas importantes

- **Datas em TEXT ISO (`YYYY-MM-DD`)**: SQLite não tem tipo `date` nativo; TEXT é o padrão e compara lexicograficamente bem. Conversão para `Date` acontece no frontend via `date-fns`.
- **`entity_type` + `entity_id` polimórfico em `events`**: SQLite não tem FK polimórfica. A integridade é garantida **na camada de serviço** (ao deletar um ativo, apagar seus eventos; ao criar evento, validar existência). Documentar isso em `DATA-MODEL.md`.
- **`class_calculated`**: campo separado de `class` (manual) — o `app.js` já sinaliza divergência (`classe-calc`). O service de assets recalcula quando eventos mudam.
- **`blocked`**: booleano explícito. Hoje é derivado de "classe D"; futuramente pode ter regra própria.
- **WAL mode**: `PRAGMA journal_mode = WAL` no `client.ts` melhora concorrência leitura/escrita. `PRAGMA foreign_keys = ON` é obrigatório para as FKs valerem.
- **Backup**: o banco é um único arquivo `sqlite.db`. Rotina de backup = copiar o arquivo (com WAL, copiar `.db`, `.db-wal`, `.db-shm` em conjunto ou usar `VACUUM INTO`).

### 6.4 Como o `dadosContrato` some

Hoje existe a matriz `dadosContrato = { SPS: [1,2,2,3,0], ... }`. Na migração, **ela deixa de existir** e vira consulta:

```sql
SELECT c.slug AS contrato, a.class, COUNT(*) AS total
FROM assets a JOIN contracts c ON c.id = a.contract_id
GROUP BY c.slug, a.class;
```

O `dashboard.service.ts` retorna exatamente o shape `{ contrato, classes: { A, B, C, D, ND } }` para o frontend — mas agora derivado.

---

## 7. API REST (Hono + Zod OpenAPI)

### 7.1 Convenções

- Base: `/api`
- JSON em request/response.
- Erros: `{ error: { code, message, details? } }` com status HTTP adequado.
- Paginação: `?page=1&pageSize=50` (default 50, máx 200).
- Filtros: query params (`?contract=SPS&class=D&foco=VP0004`).
- Geração automática de OpenAPI em `/api/openapi.json` e UI em `/api/docs`.

### 7.2 Endpoints

#### Contratos
| Método | Rota | Descrição |
|---|---|---|
| GET | `/contracts` | Lista contratos. |
| POST | `/contracts` | Cria contrato. |
| PATCH | `/contracts/:id` | Atualiza. |
| DELETE | `/contracts/:id` | Remove (bloqueia se tiver ativos). |

#### Ativos
| Método | Rota | Descrição |
|---|---|---|
| GET | `/assets` | Lista com filtros `contract`, `class`, `foco`, `search`. |
| GET | `/assets/:code` | Detalhe (inclui sub-ativos e eventos). |
| POST | `/assets` | Cria. Recalcula classe. |
| PATCH | `/assets/:code` | Atualiza. |
| DELETE | `/assets/:code` | Remove (cascata em sub-ativos e eventos). |

#### Sub-ativos
| Método | Rota | Descrição |
|---|---|---|
| GET | `/sub-assets` | Filtros `parent`, `contract`, `class`. |
| GET | `/sub-assets/:code` | Detalhe + eventos. |
| POST | `/sub-assets` | Cria. |
| PATCH | `/sub-assets/:code` | Atualiza. |
| DELETE | `/sub-assets/:code` | Remove. |

#### Eventos
| Método | Rota | Descrição |
|---|---|---|
| GET | `/events` | Filtros `entityType`, `entityId`, `since`. |
| POST | `/events` | Cria. Dispara recálculo de classe do pai. |
| PATCH | `/events/:id` | Atualiza. |
| DELETE | `/events/:id` | Remove. Dispara recálculo. |

#### Dashboard (agregados)
| Método | Rota | Descrição |
|---|---|---|
| GET | `/dashboard/kpis?contract&class&foco` | Retorna `{ ativos, subativos, eventos, bloqueados }` + contextos. |
| GET | `/dashboard/classes?contract&class&foco` | Distribuição por classe (para os gráficos de barra). |
| GET | `/dashboard/contracts?class` | Matriz contrato × classe (para stacked chart). |
| GET | `/dashboard/heatmap?contract&class` | Mesma matriz, com totais por linha. |
| GET | `/dashboard/availability?contract&foco` | `{ disponivel, indisponivel, nd, total, pct }`. |
| GET | `/dashboard/top-assets?contract&class&foco&limit` | Top N ativos D/C ordenados. |
| GET | `/dashboard/top-subassets?contract&class&foco&limit` | Top N sub-ativos. |

#### Importação
| Método | Rota | Descrição |
|---|---|---|
| POST | `/imports/csv` | Recebe CSV (multipart), valida, faz upsert em transação, retorna resumo (`created`, `updated`, `skipped`, `errors`). |
| GET | `/imports/template` | Baixa CSV modelo. |

### 7.3 Exemplo de módulo (padrão a seguir)

```ts
// apps/api/src/modules/assets/assets.schemas.ts
import { z } from '@hono/zod-openapi';
import { ClassEnum } from '@force/shared/schemas/asset';

export const AssetSchema = z.object({
  id: z.number(),
  code: z.string(),
  plate: z.string().nullable(),
  contractSlug: z.string(),
  class: ClassEnum,
  classCalculated: ClassEnum.nullable(),
  recommendation: z.string().nullable(),
  blocked: z.boolean(),
}).openapi('Asset');

export const CreateAssetSchema = z.object({
  code: z.string().min(1),
  plate: z.string().optional(),
  contractSlug: z.string(),
  class: ClassEnum,
  recommendation: z.string().optional(),
});

export const ListAssetsQuerySchema = z.object({
  contract: z.string().optional(),
  class: ClassEnum.optional(),
  foco: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
});
```

```ts
// apps/api/src/modules/assets/assets.routes.ts
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi';
import * as service from './assets.service';
import { AssetSchema, CreateAssetSchema, ListAssetsQuerySchema } from './assets.schemas';

export const assetsRoutes = new OpenAPIHono();

assetsRoutes.openapi(
  createRoute({
    method: 'get', path: '/assets',
    request: { query: ListAssetsQuerySchema },
    responses: { 200: { description: 'OK', content: { 'application/json': { schema: z.object({ items: z.array(AssetSchema), total: z.number() }) } } } },
  }),
  async (c) => {
    const q = c.req.valid('query');
    return c.json(await service.list(q));
  }
);
```

```ts
// apps/api/src/modules/assets/assets.service.ts
import { db } from '../../db/client';
import { assets, contracts } from '@force/db/schema';
import { eq, and, like } from 'drizzle-orm';
import type { ListAssetsQuery } from './assets.schemas';

export async function list(q: ListAssetsQuery) {
  const conditions = [];
  if (q.contract) conditions.push(eq(contracts.slug, q.contract));
  if (q.class) conditions.push(eq(assets.class, q.class));
  if (q.search) conditions.push(like(assets.code, `%${q.search}%`));
  // ...paginação e join
}
```

> **Regra:** rotas só validam e delegam. Services só orquestram. Quem escreve SQL é o Drizzle no service (não na rota).

---

## 8. Frontend — componentes, hooks e store

### 8.1 Mapa `app.js` → React

| Hoje (`app.js`) | Componente / Hook novo |
|---|---|
| `carregarTodos(['sidebar','topbar'])` | `<AppShell/>` com `<Sidebar/>` e `<Topbar/>` |
| `carregarTodos([filtros, foco-hero, kpi-grid, ...])` | Componentes React normais (não há mais carregamento dinâmico de HTML) |
| `document.addEventListener('filtro:contrato')` | `useFilterStore.setContrato()` + selectors nos hooks |
| `atualizarKPIs()` | `useKpis()` + `<KpiGrid/>` + `<KpiCard/>` |
| `renderizarGraficos()` | `<ClassesChartCard/>`, `<ContractStackedChart/>`, `<ContractDonut/>` + hooks |
| `renderizarDisponibilidade()` | `<AvailabilityGauge/>` + `useAvailability()` |
| `renderizarTabelaContrato()` | `<ContractHeatmap/>` + `useHeatmap()` |
| `renderizarTopAtivos/Subativos()` | `<TopAssetsTable/>`, `<TopSubassetsTable/>` + `useTopAssets()` |
| `renderizarInspector()` + `abrirInspector()` | `<InspectorSheet/>` (Radix `Sheet`) |
| `focarAtivo()` / `sairDoFoco()` | Ações `setFoco()` / `sairDoFoco()` no store |
| Flip da carta (`setTimeout`, `.flipado`) | `<ClassesChartCard/>` com Framer Motion (`AnimatePresence mode="wait"`) |
| Tema (`tema:mudou`) | `useThemeStore` + `class` strategy do Tailwind |
| `corGrade()`, `corEixo()` | `useTheme()` + leitura de CSS var |
| `classeTag()` | `@force/shared/domain/classes` |

### 8.2 Store global (`filter-store.ts`)

```ts
type FilterState = {
  contrato: string;         // 'todos' | slug
  classe: 'todas' | Class;
  focoId: string | null;    // 'VP0004' | null
  selecionado: { id: string; tipo: 'ativo' | 'subativo' } | null;
  setContrato(slug: string): void;
  setClasse(c: FilterState['classe']): void;
  setFoco(id: string | null): void;
  setSelecionado(v: FilterState['selecionado']): void;
  limpar(): void;
  sairDoFoco(): void;
};
```

- **Não colocar dados do servidor no Zustand.** Dados do servidor ficam no TanStack Query (cache). Zustand só guarda **estado de UI** (filtros, seleção, tema).
- Ações que mudam filtros **devem invalidar queries** dependentes — feito via query keys no TanStack Query.

### 8.3 Query keys (padrão)

```ts
// lib/api/query-keys.ts
export const qk = {
  kpis: (f: Filters) => ['kpis', f] as const,
  classes: (f: Filters) => ['classes', f] as const,
  contracts: (f: Filters) => ['contracts-matrix', f] as const,
  availability: (f: Filters) => ['availability', f] as const,
  topAssets: (f: Filters) => ['top-assets', f] as const,
  topSubassets: (f: Filters) => ['top-subassets', f] as const,
  asset: (code: string) => ['asset', code] as const,
  events: (entityType: string, entityId: number) => ['events', entityType, entityId] as const,
};
```

### 8.4 Hook exemplo (`useKpis.ts`)

```ts
export function useKpis() {
  const contrato = useFilterStore(s => s.contrato);
  const classe = useFilterStore(s => s.classe);
  const focoId = useFilterStore(s => s.focoId);
  const filters = { contrato, classe, focoId };

  return useQuery({
    queryKey: qk.kpis(filters),
    queryFn: () => api.getKpis(filters),
    staleTime: 30_000,
    placeholderData: keepPreviousData, // evita "piscar" ao trocar filtro
  });
}
```

### 8.5 Componente exemplo (`AvailabilityGauge.tsx`)

```tsx
export function AvailabilityGauge() {
  const { data, isLoading } = useAvailability();
  const ctx = useAvailabilityContext(); // 'Toda a frota' | 'Contrato SPS' | 'Ativo em foco...'
  if (isLoading || !data) return <CardSkeleton />;

  const semIndisponiveis = data.indisponivel === 0;

  return (
    <Card className={cn('relative', semIndisponiveis && 'estado-neutro')}>
      <CardHeader>
        <CardTitle>Disponibilidade</CardTitle>
        <CardDescription className={cn(ctx.ativo && 'text-accent')}>{ctx.texto}</CardDescription>
      </CardHeader>
      <CardContent className="relative">
        <GaugeChart
          disponivel={data.disponivel}
          indisponivel={data.indisponivel}
          total={data.total}
        />
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <span className={cn('text-4xl font-bold', toneFromPct(data.pct))}>
            {data.pct}%
          </span>
        </div>
      </CardContent>
      <CardFooter>
        {/* legenda A+B+C, D, ND — mesmos ids dispo-comp-a/b/c */}
      </CardFooter>
    </Card>
  );
}
```

### 8.6 Regra sobre dados derivados

> **O frontend não recalcula KPIs, disponibilidade, heatmap ou distribuição.** Ele apenas exibe o que a API devolve. A única exceção planejada é **classe calculada** (o backend já entrega pronta).

---

## 9. Convenções e padrões

### 9.1 Nomenclatura

- **Arquivos**: `kebab-case.ts` / `PascalCase.tsx` para componentes.
- **Componentes**: `PascalCase`.
- **Hooks**: `useAlgumaCoisa`.
- **Stores**: `useXxxStore`.
- **Schemas Zod**: `XxxSchema`, `CreateXxxSchema`, `UpdateXxxSchema`.
- **Rotas API**: plural minúsculo (`/assets`, `/sub-assets`).
- **Tabelas SQLite**: snake_case plural (`contracts`, `sub_assets`, `events`).

### 9.2 Camadas e dependências permitidas

```
web  ──▶ shared            (tipos/domínio/zod)
web  ──▶ api (via HTTP)    (nunca importa direto)
api  ──▶ shared
api  ──▶ db
db   ──▶ shared (opcional)
shared ──▶ (nada)
```

Proibido: `web` importar `db`; `db` importar `api`; `shared` importar React.

### 9.3 Estilo (Tailwind)

- Tokens em `tailwind.config.ts` mapeando CSS vars: `accent`, `A`, `B`, `C`, `D`, `ND`.
- Classes condicionais sempre via `cn()` (`clsx` + `tailwind-merge`).
- Nada de `style={{ ... }}` inline exceto quando o valor é dinâmico (ex.: `rgba` do heatmap, largura de barra de percentual).
- Estados visuais (`estado-neutro`, `foco-ativo`, `tema-escuro`) viram classes utilitárias próprias em `globals.css`.

### 9.4 Tratamento de erro

- **API**: `AppError` + `onError` centralizado. Toda resposta de erro tem `{ error: { code, message } }`.
- **Frontend**: `ErrorBoundary` por rota; `sonner` para toasts de erro de mutação.
- **Falha de validação**: 422 com `details` por campo.

### 9.5 Commits e PRs

- **Conventional Commits**: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`.
- PRs pequenos (< 400 linhas), com descrição do que muda e checklist.
- Uma PR = uma fase ou subfase do roadmap (ver §11).

### 9.6 Logs

- Backend: `pino` com `requestId`. Em dev, pretty; em prod, JSON.
- Frontend: `console.error` apenas em `catch` de mutação; não logar em produção.

---

## 10. Setup local (onboarding)

### 10.1 Pré-requisitos

- Node.js ≥ 20 (ou Bun ≥ 1.1)
- pnpm ≥ 9
- Git

### 10.2 Passo a passo

```bash
# 1. Clonar
git clone <repo> force-dashboard
cd force-dashboard

# 2. Instalar
pnpm install

# 3. Configurar env
cp .env.example .env
# editar DATABASE_URL=./data/force.sqlite (ou caminho desejado)

# 4. Criar/migrar banco
pnpm db:generate      # gera migrations a partir do schema
pnpm db:migrate       # aplica no arquivo SQLite
pnpm db:seed          # popula com dados iniciais (mock + CSV opcional)

# 5. Rodar em dev (web + api em paralelo via turbo)
pnpm dev
# web: http://localhost:5173
# api: http://localhost:3001
# docs: http://localhost:3001/api/docs
```

### 10.3 Scripts do `package.json` (raiz)

| Script | Ação |
|---|---|
| `dev` | `turbo run dev` (web + api) |
| `build` | `turbo run build` |
| `lint` | `turbo run lint` |
| `test` | `turbo run test` |
| `typecheck` | `turbo run typecheck` |
| `db:generate` | `pnpm -F @force/db drizzle-kit generate` |
| `db:migrate` | `pnpm -F @force/db drizzle-kit migrate` |
| `db:seed` | `pnpm -F @force/db tsx src/seed.ts` |
| `db:studio` | `pnpm -F @force/db drizzle-kit studio` |

### 10.4 Checklist de onboarding (para o novo dev)

- [ ] Leu `README.md` e `docs/MIGRATION.md`.
- [ ] Rodou `pnpm dev` e acessou o dashboard.
- [ ] Rodou `pnpm test` — tudo verde.
- [ ] Abriu `/api/docs` e explorou os endpoints.
- [ ] Fez um commit de "hello world" (ex.: corrigiu um typo em doc).
- [ ] Leu `docs/CONVENTIONS.md`.

---

## 11. Roadmap de migração (fases)

Cada fase é entregável e testável de forma independente. Recomenda-se **PR por fase** (ou por subfase, se grande).

### Fase 0 — Fundação (≈ 1 semana)

- Setup do monorepo (pnpm + turbo), TS strict, ESLint, Prettier.
- `packages/shared` com `classes`, `dates`, `availability` + testes unitários.
- `packages/db` com schema Drizzle + `client` + migrations iniciais.
- `apps/api` com Hono "hello world" + `/api/health`.
- `apps/web` com Vite + Tailwind + shadcn + tela vazia.
- Docs: `ARCHITECTURE.md`, `ONBOARDING.md`, `.env.example`.

**Critério de pronto:** `pnpm dev` sobe web + api; `pnpm test` verde; CI rodando lint + typecheck + test.

### Fase 1 — Dados e seed (≈ 1 semana)

- `seed.ts` populando contratos, ativos, sub-ativos e eventos com os dados do `app.js`.
- Endpoints `GET /contracts`, `/assets`, `/sub-assets`, `/events` (somente leitura).
- `docs/DATA-MODEL.md` com o schema comentado.

**Pronto:** `GET /assets` retorna a mesma lista de `topAtivos` do `app.js`.

### Fase 2 — Dashboard agregado (≈ 1 semana)

- `dashboard.service.ts` com KPIs, classes, matriz contrato×classe, heatmap, disponibilidade, top N.
- Endpoints `/dashboard/*` com `@hono/zod-openapi`.
- Testes de integração (Supertest ou `app.request`) para cada agregado.

**Pronto:** todos os números do dashboard atual têm endpoint correspondente, com testes.

### Fase 3 — Frontend base (≈ 1 semana)

- `AppShell`, `Sidebar`, `Topbar`, `ThemeToggle` (temas claro/escuro).
- `filter-store` (Zustand) + `<Filters/>` com chips.
- `lib/api` (client tipado + endpoints) + TanStack Query provider.
- Rota `/` mostrando placeholder.

**Pronto:** filtros mudam estado global; tema persiste em `localStorage`; chamadas à API funcionam.

### Fase 4 — KPIs e gráficos (≈ 1,5 semana)

- `<KpiGrid/>` + `<KpiCard/>` (incluindo `estado-neutro`).
- `<ClassesChartCard/>` com flip (Framer Motion) — ativos ↔ sub-ativos.
- `<ContractStackedChart/>` (Chart.js).
- `<ContractDonut/>` (quando `contrato !== 'todos'`).

**Pronto:** KPIs e gráficos respondem aos filtros e ao foco, fiéis ao `app.js`.

### Fase 5 — Tabelas, heatmap e inspector (≈ 1,5 semana)

- `<ContractHeatmap/>`.
- `<TopAssetsTable/>` e `<TopSubassetsTable/>` (TanStack Table).
- `<InspectorSheet/>` (Radix Sheet) com situação, ledger de eventos e relações.
- Ações `setFoco`, `sairDoFoco`, `setSelecionado` no store.

**Pronto:** clique numa linha abre inspector; duplo-clique foca ativo; ESC fecha/sai do foco.

### Fase 6 — Disponibilidade e foco (≈ 1 semana)

- `<AvailabilityGauge/>` (Chart.js doughnut 180°) com `estado-neutro` e `destaque-suave`.
- `<FocusHero/>` condicional a `focoId`.
- Integração do foco com todos os agregados (KPIs, disponibilidade, tabelas, gráficos).

**Pronto:** comportamento de foco idêntico ao `app.js`.

### Fase 7 — CRUD (substituir planilha) (≈ 2 semanas)

> Esta é a fase que **elimina a dependência de planilha**. Sem ela, os dados continuam read-only e alguém vai acabar editando o `.sqlite` na mão (não queremos).

- Telas `/ativos`, `/sub-ativos`, `/eventos` com listagem + formulários.
- `react-hook-form` + `zod` espelhando schemas da API.
- Endpoints `POST/PATCH/DELETE` para os três recursos.
- Recálculo de `class_calculated` no service ao criar/editar/remover evento.
- Toast de sucesso/erro; confirmação antes de deletar.
- Tela `/importar` com upload de CSV (bootstrap dos dados existentes).
- Endpoint `POST /imports/csv` transacional com resumo (`created`, `updated`, `skipped`, `errors`).

**Pronto:** é possível criar, editar e remover ativos, sub-ativos e eventos **pela interface**, sem tocar em planilha.

### Fase 8 — Polimento e produção (≈ 1 semana)

- Testes e2e (Playwright): fluxo filtro → inspector → foco → ESC → CRUD.
- Acessibilidade (foco, teclado, labels).
- Performance (memoização de hooks, `keepPreviousData`).
- Documentação final + `CHANGELOG.md`.
- Empacotamento (build + script de deploy + rotina de backup do SQLite).

**Pronto:** sistema rodando em produção local/on-premise, sem planilha.

### Estimativa total

≈ **10 a 12 semanas** com 1 dev full-time; menos com 2 devs em paralelo após Fase 2 (front e back seguem independentes).

---

## 12. Estratégia de testes

### 12.1 Pirâmide

| Nível | Ferramenta | O que cobre |
|---|---|---|
| Unitário (domínio) | Vitest | `classes`, `dates`, `availability`, agregações puras. |
| Unitário (services) | Vitest | `assets.service`, `events.service` com banco em memória (`:memory:`) e migrations aplicadas. |
| Integração (API) | Vitest + `app.request()` | Cada endpoint: 200, 404, 422, 500. Contrato de resposta. |
| Componente | Testing Library | `<KpiCard/>`, `<AvailabilityGauge/>`, `<Filters/>`. |
| e2e | Playwright | Fluxo completo: filtro → foco → inspector → CRUD → import. |

### 12.2 O que **precisa** ter teste (mínimo obrigatório)

- `diasDesde`, `classificarDias` (mudam com o tempo, alto risco).
- `availability` (`ND` fora do total, `semIndisponiveis`).
- `dashboard.service`: cada agregado com pelo menos 2 cenários (filtro e foco).
- `events.service`: criar/remover evento recalcula classe do pai.
- `imports.service`: CSV válido, CSV com linha inválida (não derruba a transação inteira), CSV duplicado (upsert).
- Endpoints `POST/PATCH/DELETE` de ativos e eventos.
- Componente `<AvailabilityGauge/>` no estado `estado-neutro`.

### 12.3 CI

Pipeline mínimo:
1. `pnpm lint`
2. `pnpm typecheck`
3. `pnpm test`
4. `pnpm build`
5. (opcional) Playwright em PRs que tocam `web`.

---

## 13. Manutenção e governança

### 13.1 Dono do documento

- Uma pessoa é **owner** deste documento (atualizar quando decisões mudarem).
- Toda decisão arquitetural relevante vira uma **ADR** (ver §14) anexada.
- Documento é revisado a cada fase do roadmap.

### 13.2 Fluxo para adicionar feature

1. Abrir issue descrevendo o "porquê".
2. Se envolve nova tabela/coluna → criar migration + atualizar `DATA-MODEL.md`.
3. Se envolve novo endpoint → adicionar schema Zod + rota + teste.
4. Se envolve novo componente → seguir estrutura `features/<feature>/`.
5. PR + revisão + merge.

### 13.3 Fluxo para mudar schema (migrations)

```bash
pnpm db:generate   # gera SQL a partir do schema.ts
# revisar o SQL em packages/db/migrations
pnpm db:migrate    # aplica em dev
pnpm db:seed       # re-seed se necessário
# atualizar docs/DATA-MODEL.md
```

> **Nunca** editar migration já aplicada. Sempre gerar nova.

### 13.4 Backup e recuperação (SQLite)

- Backup diário: `sqlite3 force.sqlite ".backup 'backup-YYYY-MM-DD.sqlite'"` (ou `VACUUM INTO`).
- Restauração: parar a API, substituir o `.sqlite`, iniciar.
- O arquivo é pequeno — pode ir para storage simples (S3, drive da equipe).
- Considerar versionar o `.db` **não** no git; versionar apenas migrations e seed.

### 13.5 Segurança (baseline)

- `.env` fora do git; `.env.example` versionado.
- CORS restrito ao host do frontend em produção.
- Rate limit simples no Hono (`hono-rate-limiter`) para `/imports/*`.
- Sanitização de CSV no import (limite de tamanho, número de linhas).
- Autenticação fica para fase futura; até lá, o sistema **não deve** expor a API publicamente.

### 13.6 Onboarding de novo colaborador

Ver §10.4. Tempo-alvo: **meio dia** para ambiente rodando + primeiro commit.

---

## 14. ADRs — decisões arquiteturais

ADRs registram decisões relevantes com contexto e consequência. Ficam em `docs/adr/NNNN-titulo.md`. Abaixo as iniciais.

### ADR-0001 — Usar SQLite como fonte de verdade

- **Contexto:** hoje os dados são planilhas + mocks em `app.js`.
- **Decisão:** SQLite (arquivo local) + Drizzle. Um arquivo = backup trivial; zero infra.
- **Consequência:** precisa de API (não roda no browser). Bom para on-premise. Se um dia precisar multi-instância, migrar para Postgres (Drizzle abstrai bem).

### ADR-0002 — Monorepo com pnpm workspaces

- **Contexto:** queremos compartilhar tipos e schemas entre front e back.
- **Decisão:** monorepo pnpm + Turborepo.
- **Consequência:** onboarding um pouco maior; ganho grande de consistência e refactor.

### ADR-0003 — REST com Hono + Zod OpenAPI (não tRPC)

- **Contexto:** equipe pode ter gente não-TS; documentação importa.
- **Decisão:** REST tipado com `@hono/zod-openapi`.
- **Consequência:** mais boilerplate que tRPC, mas portável, testável com curl, gera docs. Se virar overhead, tRPC pode ser reavaliado.

### ADR-0004 — Chart.js (react-chartjs-2) na migração inicial

- **Contexto:** gauge semicircular, datalabels e stacked chart atuais.
- **Decisão:** manter Chart.js via `react-chartjs-2` para migração 1:1.
- **Consequência:** comportamento preservado. Trocar para Recharts/Tremor fica como opção futura (não bloqueia a migração).

### ADR-0005 — Estado de UI no Zustand, estado de servidor no TanStack Query

- **Contexto:** o `app.js` mistura filtros globais e dados renderizados.
- **Decisão:** separação estrita. Zustand = filtros/seleção/foco/tema. TanStack Query = dados da API.
- **Consequência:** elimina `renderizarTudo()` manual; invalidação de query cuida do re-render.

### ADR-0006 — Eventos polimórficos com `entity_type` + `entity_id`

- **Contexto:** eventos pertencem a ativo OU sub-ativo.
- **Decisão:** tabela `events` única com `entity_type` + `entity_id`, integridade na camada de serviço.
- **Consequência:** menos duplicação; exige cuidado em delete (cascata via service). Alternativa (duas tabelas) descartada por simplicidade.

### ADR-0007 — Cálculo de agregados no servidor

- **Contexto:** `dadosContrato` e contagens eram hardcoded no cliente.
- **Decisão:** todo agregado (KPI, heatmap, disponibilidade) é calculado no `dashboard.service`.
- **Consequência:** frontend simples; um único ponto para mudar regra de negócio; menos divergência.

---

## Anexos

### A. `.env.example`

```env
# API
PORT=3001
CORS_ORIGIN=http://localhost:5173

# Banco
DATABASE_URL=./data/force.sqlite

# Frontend
VITE_API_URL=http://localhost:3001/api
```

### B. `pnpm-workspace.yaml`

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### C. `turbo.json` (resumo)

```json
{
  "tasks": {
    "dev": { "cache": false, "persistent": true },
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "test": { "dependsOn": ["^build"] },
    "lint": {},
    "typecheck": { "dependsOn": ["^build"] }
  }
}
```

### D. Glossário

| Termo | Significado |
|---|---|
| **Ativo** | Veículo (ex.: `VP0004`) com placa e contrato. |
| **Sub-ativo** | Item vinculado a um ativo (ex.: `SAP0016`). |
| **Evento** | Avaria, vistoria ou manutenção associada a ativo/sub-ativo. |
| **Classe** | `A`, `B`, `C`, `D`, `ND`. `D` = bloqueado/indisponível. |
| **Classe calculada** | Classe derivada dos eventos em aberto (pode divergir da manual). |
| **Disponibilidade** | `(A + B + C) / (A + B + C + D)` — `ND` fora do total. |
| **Foco** | Modo em que o dashboard inteiro reflete um ativo específico. |

---

**Fim do documento.**

---

## Próximos passos sugeridos

1. **Validar este documento com quem vai manter o sistema** — principalmente as decisões de stack (Hono vs Express, Chart.js vs Recharts, REST vs tRPC).
2. **Criar `docs/adr/` e mover as ADRs** para arquivos individuais.
3. **Abrir as issues da Fase 0** já referenciando este doc.
4. Quando a Fase 0 estiver de pé, eu posso ajudar a montar:
   - O `schema.ts` do Drizzle completo.
   - O `seed.ts` com os dados exatos do `app.js`.
   - O `dashboard.service.ts` com os agregados (KPIs, heatmap, disponibilidade).
   - O esqueleto do `filter-store` + `<Filters/>` + `<KpiGrid/>`.

Quer que eu já detalhe a **Fase 0** em issues/tarefas prontas para abrir, ou prefere que eu comece pelo **schema + seed** do SQLite para termos dados reais rodando primeiro?