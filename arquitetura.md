# force-dashboard — Documentação Técnica

> **Versão:** 0.0.1
> **Escopo:** arquitetura do monorepo, fluxo de dados, mapa de arquivos e receitas operacionais.
> **Público:** desenvolvedores que vão manter/evoluir o sistema.
> **Status atual:** Fase 0 concluída (base + hello world). Fase 1 em andamento (seed + leitura de assets).

> ⚠️ **Este documento está parcialmente desatualizado.** O código atual difere do que está descrito abaixo:
> - Não existem `apps/api/src/routes/` nem `packages/db/src/repositories/`. Cada recurso fica em `apps/api/src/modules/<recurso>/` com `<recurso>.routes.ts` e `<recurso>.service.ts`, e o service faz as queries direto com `db` (importando `drizzle-orm`).
> - `@force/db` exporta só `schema` e `client`. O caminho do banco vem de `DATABASE_PATH` (padrão `<repo>/data/force.sqlite`).
> - O projeto está além da Fase 1: já há CRUD de ativos, sub-ativos, pneus e eventos, importação de planilha, lixeira e dashboard.
> - As "Regras de ouro" 2 e 4 (queries só em `packages/db`, barrel de `repositories/`) não refletem a prática atual.
> - O README da raiz tem o passo a passo atual de instalação e execução.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Stack tecnológica](#2-stack-tecnológica)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Fluxo de dados](#4-fluxo-de-dados)
5. [Camadas em detalhe](#5-camadas-em-detalhe)
   - 5.1 [Banco físico](#51-banco-físico-dataforcesqlite)
   - 5.2 [Configuração do CLI do Drizzle](#52-configuração-do-cli-do-drizzle-drizzlekits-para-o-cli)
   - 5.3 [Conexão runtime](#53-conexão-runtime-clientts-para-o-runtime-da-app)
   - 5.4 [Schema](#54-schema-schemats--fonte-da-verdade-dos-dados)
   - 5.5 [Repositórios](#55-repositórios-repositoriest--as-queries)
   - 5.6 [Barrel do pacote db](#56-barrel-do-pacote-db-indexts--porta-de-entrada)
   - 5.7 [Pacote shared](#57-pacote-shared-packageshared--domínio-puro)
   - 5.8 [Rotas da API](#58-rotas-da-api-appsapisrcroutests--handlers-http)
   - 5.9 [App da API](#59-app-da-api-appsapisrcappts--registro-de-rotas)
   - 5.10 [Server da API](#510-server-da-api-appsapisrcserverts--entrypoint)
   - 5.11 [Vite config](#511-vite-config-appswebviteconfigts--build--proxy)
   - 5.12 [Cliente HTTP do web](#512-cliente-http-do-web-appswebsrclibapits)
   - 5.13 [Hooks](#513-hooks-appswebsrchooksts--react-query)
   - 5.14 [UI](#514-ui-appswebsrccomponents-e-apptsx)
6. [Regras de ouro](#6-regras-de-ouro)
7. [Receitas operacionais](#7-receitas-operacionais)
   - 7.1 [Alterar o banco (tabela/coluna)](#71-alterar-o-banco-tabelacoluna)
   - 7.2 [Alterar uma query existente](#72-alterar-uma-query-existente)
   - 7.3 [Criar um endpoint novo](#73-criar-um-endpoint-novo)
   - 7.4 [Criar uma regra de domínio](#74-criar-uma-regra-de-domínio)
   - 7.5 [Alterar visual / tema](#75-alterar-visual--tema)
   - 7.6 [Adicionar dependência externa](#76-adicionar-dependência-externa)
   - 7.7 [Adicionar pacote/app ao monorepo](#77-adicionar-pacoteapp-ao-monorepo)
8. [Arquivos gerados vs. editáveis](#8-arquivos-gerados-vs-editáveis)
9. [Checklist de integridade](#9-checklist-de-integridade)
10. [Troubleshooting](#10-troubleshooting)
11. [Glossário](#11-glossário)

---

## 1. Visão geral

O `force-dashboard` é um **monorepo** (Turborepo + pnpm workspaces) dividido em duas aplicações e dois pacotes:

| Pacote/App | Caminho | Responsabilidade |
|---|---|---|
| `@force/api` | `apps/api` | Backend HTTP (Hono) — expõe dados via REST |
| `@force/web` | `apps/web` | Frontend SPA (React + Vite + Tailwind + shadcn) |
| `@force/db` | `packages/db` | Acesso ao SQLite via Drizzle ORM |
| `@force/shared` | `packages/shared` | Domínio puro + schemas Zod (usado por API e web) |

**Princípio arquitetural:** cada pacote tem **uma** responsabilidade. O dado flui em um sentido único (db → api → web). Nenhuma camada "pula" a anterior.

---

## 2. Stack tecnológica

| Camada | Tecnologia | Versão | Papel |
|---|---|---|---|
| Gerenciador de pacotes | pnpm | ≥ 9 | workspaces |
| Orquestrador | Turborepo | 2.x | cache + paralelismo de tasks |
| Runtime | Node.js | ≥ 20 LTS | base |
| Backend HTTP | Hono | 4.x | rotas |
| Validação | Zod | 3.x | schemas compartilhados |
| ORM | Drizzle ORM | 0.31.x | queries tipadas |
| Banco | SQLite (better-sqlite3) | 11.x | persistência local |
| CLI do banco | drizzle-kit | 0.22.x | migrations e studio |
| Frontend | React | 19.x | UI |
| Bundler | Vite | 8.x | dev server + build |
| Estilo | Tailwind CSS | 4.x | utilitários |
| Componentes | shadcn/ui | latest | blocos prontos |
| Estado servidor | TanStack Query | 5.x | cache de fetch |
| Roteamento | React Router | 7.x | navegação (a partir da Fase 2) |

---

## 3. Estrutura de pastas

```
force-dashboard/
├── apps/
│   ├── api/                          # @force/api
│   │   ├── src/
│   │   │   ├── app.ts                # instância Hono + registro de rotas
│   │   │   ├── server.ts             # entrypoint (serve na :3001)
│   │   │   └── routes/
│   │   │       └── assets.ts         # handlers de /assets
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                          # @force/web
│       ├── src/
│       │   ├── main.tsx              # bootstrap React + QueryClientProvider
│       │   ├── App.tsx               # componente raiz / rota raiz
│       │   ├── index.css             # Tailwind + tokens shadcn
│       │   ├── lib/
│       │   │   ├── api.ts            # cliente HTTP tipado
│       │   │   └── utils.ts          # cn() (clsx + twMerge)
│       │   ├── hooks/
│       │   │   └── useAssets.ts      # useQuery
│       │   └── components/
│       │       ├── ui/               # componentes shadcn (button, card, badge)
│       │       └── ...               # componentes próprios
│       ├── vite.config.ts            # plugins + proxy /api → :3001
│       └── package.json
├── packages/
│   ├── db/                           # @force/db
│   │   ├── src/
│   │   │   ├── schema.ts             # tabelas (fonte da verdade)
│   │   │   ├── client.ts             # conexão SQLite (db)
│   │   │   ├── index.ts              # barrel do pacote
│   │   │   ├── seed.ts               # popula dados iniciais
│   │   │   └── repositories/
│   │   │       └── assets.ts         # queries de assets
│   │   ├── migrations/               # geradas por drizzle-kit
│   │   ├── drizzle.config.ts         # config do CLI
│   │   └── package.json
│   └── shared/                       # @force/shared
│       ├── src/
│       │   ├── domain/
│       │   │   ├── classes.ts        # ClassEnum, tipo Class
│       │   │   └── dates.ts          # diasDesde, classificarDias
│       │   └── index.ts              # barrel do pacote
│       └── package.json
├── data/
│   └── force.sqlite                  # arquivo binário do banco
├── turbo.json                        # pipeline de tasks
├── pnpm-workspace.yaml               # escopo dos workspaces
├── tsconfig.base.json                # TS base compartilhado
└── package.json                      # raiz (orquestração)
```

---

## 4. Fluxo de dados

```
┌─────────────────────────────────────────────────────────────┐
│  data/force.sqlite       ← arquivo binário (o banco real)   │
└──────────────────────┬──────────────────────────────────────┘
                       │ lido/escrito por
┌──────────────────────▼──────────────────────────────────────┐
│  packages/db/src/client.ts    expõe `db` (Drizzle)          │
└──────────────────────┬──────────────────────────────────────┘
                       │ tipado por
┌──────────────────────▼──────────────────────────────────────┐
│  packages/db/src/schema.ts    declaração das tabelas        │
└──────────────────────┬──────────────────────────────────────┘
                       │ consultado por
┌──────────────────────▼──────────────────────────────────────┐
│  packages/db/src/repositories/*.ts    queries (funções)     │
└──────────────────────┬──────────────────────────────────────┘
                       │ reexportado por
┌──────────────────────▼──────────────────────────────────────┐
│  packages/db/src/index.ts     barrel: único ponto público   │
└──────────────────────┬──────────────────────────────────────┘
                       │ importado por
┌──────────────────────▼──────────────────────────────────────┐
│  apps/api/src/routes/*.ts     query → resposta HTTP         │
└──────────────────────┬──────────────────────────────────────┘
                       │ montado em
┌──────────────────────▼──────────────────────────────────────┐
│  apps/api/src/app.ts          registro de rotas + CORS      │
└──────────────────────┬──────────────────────────────────────┘
                       │ servido por
┌──────────────────────▼──────────────────────────────────────┐
│  apps/api/src/server.ts       http://localhost:3001         │
└──────────────────────┬──────────────────────────────────────┘
                       │ fetch('/api/...') via proxy do Vite
┌──────────────────────▼──────────────────────────────────────┐
│  apps/web/src/lib/api.ts      cliente HTTP tipado           │
└──────────────────────┬──────────────────────────────────────┘
                       │ consumido por
┌──────────────────────▼──────────────────────────────────────┐
│  apps/web/src/hooks/*.ts      useQuery (cache/loading/error)│
└──────────────────────┬──────────────────────────────────────┘
                       │ renderizado em
┌──────────────────────▼──────────────────────────────────────┐
│  apps/web/src/App.tsx         UI final                      │
└─────────────────────────────────────────────────────────────┘
```

**Regra fundamental:** o dado só flui de **cima para baixo** no diagrama. Qualquer novo campo que precise aparecer na tela tem que existir em **todas** as camadas acima dele. O `pnpm typecheck` é o guardião dessa invariante — se você esquecer uma camada, ele aponta o arquivo.

**Onde o `@force/shared` entra:** ele é importado por `apps/api` e `apps/web` **diretamente** (não passa pelo db). Serve para regras puras (sem I/O) que ambos precisam — ex.: classificar um asset em "vencido/crítico/em dia" deve dar o mesmo resultado na API e na tela.

---

## 5. Camadas em detalhe

### 5.1 Banco físico (`data/force.sqlite`)

- **O que é:** arquivo binário SQLite que guarda os dados de verdade.
- **Como é criado:** por `pnpm db:migrate` (aplica migrations) e populado por `pnpm db:seed`.
- **Quando mexer:** **nunca diretamente.** Use `drizzle-kit studio` (`pnpm db:studio`) para inspeção visual; alterações sempre via migration.
- **Backup:** copie o `.sqlite` (e os `-wal`/`-shm` se estiverem abertos).

### 5.2 Configuração do CLI do Drizzle (`drizzle.config.ts`)

- **O que é:** configura o `drizzle-kit` (CLI), **não o runtime da app**.
- **O que declara:** `dialect`, caminho do `schema.ts`, pasta de output das migrations, e a URL do banco.
- **Quando mexer:** raramente. Só se quiser trocar o caminho do schema, das migrations ou do banco.
- **⚠️ Pegadinha comum:** existem **dois** lugares que apontam para o SQLite:
  - `drizzle.config.ts` → usado pelo **CLI** (`generate`, `migrate`, `studio`)
  - `packages/db/src/client.ts` → usado pelo **runtime** (`db.select(...)`)
  
  Se você mover o arquivo do banco, precisa atualizar **os dois**.

### 5.3 Conexão runtime (`client.ts`, para o runtime da app)

- **O que é:** abre a conexão SQLite e exporta o objeto `db` (Drizzle).
- **O que faz:** aplica pragmas (`journal_mode = WAL`, `foreign_keys = ON`).
- **Quando mexer:** raramente. Só se precisar mudar o path, os pragmas, ou o modo de log.

### 5.4 Schema (`schema.ts`) — fonte da verdade dos dados

- **O que é:** declaração TypeScript de **todas** as tabelas e colunas (via `sqliteTable`).
- **Por que é especial:** é a **única** fonte da verdade. As migrations, os tipos do ORM e a inferência de `db.select()` derivam daqui.
- **Quando mexer:** sempre que adicionar/remover/alterar uma tabela ou coluna. Depois de editar, **sempre** rode `pnpm db:generate` → `pnpm db:migrate` → eventualmente `pnpm db:seed`.

### 5.5 Repositórios (`repositories/*.ts`) — as queries

- **O que é:** funções que encapsulam consultas ao banco (`listAssets`, `findAssetById`).
- **Por que existem:** mantêm as queries isoladas do HTTP. A rota chama uma função; não escreve SQL.
- **Quando mexer:** sempre que a forma de **buscar** dados mudar (filtros, ordenação, joins). Se a assinatura da função mudar (novo parâmetro), a rota que a chama vai acusar no `typecheck`.

### 5.6 Barrel do pacote db (`index.ts`) — porta de entrada

- **O que é:** arquivo que reexporta tudo que o pacote `@force/db` expõe para fora.
- **Por que existe:** os consumidores importam de `@force/db` (não de `@force/db/src/client`); o barrel é o único ponto de entrada.
- **Quando mexer:** **sempre** que criar um arquivo novo em `repositories/`. Se esquecer, os imports de fora quebram.

### 5.7 Pacote shared (`packages/shared`) — domínio puro

- **O que é:** regras de negócio que **não fazem I/O** — aritmética de datas, enums de classificação, validação Zod.
- **Por que existe:** evita que API e web tenham lógicas diferentes. Se a regra é pura e ambos precisam, vai para cá.
- **Quando mexer:** ao adicionar uma regra que é usada por ambas as apps. **Nunca** coloque `db`, `fetch` ou `window` aqui.
- **Exemplo:** `ClassEnum` (vencido, crítico, atenção, em dia) e `diasDesde(data)`.

### 5.8 Rotas da API (`apps/api/src/routes/*.ts`) — handlers HTTP

- **O que é:** recebem requisições HTTP, chamam funções de `@force/db`, devolvem JSON.
- **Por que separadas:** cada arquivo agrupa um recurso (`assets.ts`, `contracts.ts`). Mantém o `app.ts` limpo.
- **Quando mexer:** ao criar/mudar um endpoint. A rota **não** deve conter SQL nem lógica pesada — isso vai em repositórios ou shared.

### 5.9 App da API (`apps/api/src/app.ts`) — registro de rotas

- **O que é:** instância do Hono, configura CORS, define `/health`, e **monta** as rotas (`app.route('/assets', assetsRoutes)`).
- **Quando mexer:** **sempre** que criar um arquivo novo de rotas. Sem isso, a rota não existe para o cliente.

### 5.10 Server da API (`apps/api/src/server.ts`) — entrypoint

- **O que é:** sobe o servidor HTTP na porta 3001.
- **Quando mexer:** raramente. Só se mudar porta, HTTPS, ou adicionar middleware de processo.

### 5.11 Vite config (`apps/web/vite.config.ts`) — build + proxy

- **O que é:** configuração do bundler e do dev server.
- **O que faz:**
  - plugins: `@vitejs/plugin-react` + `@tailwindcss/vite`
  - alias: `@` → `./src`
  - **proxy:** `/api/*` → `http://localhost:3001/*` (o prefixo `/api` é removido)
- **Por que o proxy:** sem ele, o browser chamaria `localhost:5173/api/assets` (não existe); com ele, é redirecionado à API em `:3001`.

### 5.12 Cliente HTTP do web (`apps/web/src/lib/api.ts`)

- **O que é:** funções `fetch` tipadas que o frontend usa para chamar a API.
- **Por que existe:** o componente não deve saber a URL nem o shape do JSON. O client centraliza isso.
- **Quando mexer:** ao consumir um endpoint novo (`fetchAssets`, `fetchSubAssets`, etc.).

### 5.13 Hooks (`apps/web/src/hooks/*.ts`) — react-query

- **O que é:** hooks `useQuery`/`useMutation` que consomem o client HTTP e gerenciam cache/loading/error.
- **Por que existem:** evitam que componentes chamem `fetch` diretamente; centralizam invalidação de cache.
- **Quando mexer:** ao criar um hook para um endpoint novo. Um hook por recurso.

### 5.14 UI (`apps/web/src/components` e `App.tsx`)

- **O que é:** componentes React. `components/ui/*` são **gerados pelo shadcn** (não edite manualmente preferencialmente).
- **Quando mexer:**
  - `App.tsx` e componentes próprios: sempre.
  - `components/ui/*`: prefira **regerar** com `pnpm dlx shadcn@latest add <nome>` a editar.
- **Tema:** `src/index.css` (Tailwind v4 + tokens `--background`, `--primary`, etc.).

---

## 6. Regras de ouro

1. **Um sentido só:** db → repositório → rota → client → hook → UI. Nunca inverta.
2. **Queries moram no `packages/db`**, não em `apps/api`. Rotas orquestram, não consultam.
3. **`@force/shared` é puro.** Sem `db`, sem `fetch`, sem `window`.
4. **Barrel é obrigatório.** Novo arquivo em `repositories/` ou `domain/` → adicione o `export` no `index.ts` correspondente.
5. **Migration nunca é editada à mão.** Sempre `pnpm db:generate`.
6. **`pnpm typecheck` antes de qualquer commit.** 4/4 verde = camadas em sincronia.
7. **Pacotes internos (`@force/*`):** edite o `package.json` com `"workspace:*"`; nunca `pnpm add @force/x`.
8. **shadcn:** prefira `pnpm dlx shadcn@latest add <nome>` a escrever componente do zero.

---

## 7. Receitas operacionais

### 7.1 Alterar o banco (tabela/coluna)

A receita mais longa — cada camada depende da anterior.

**Ordem:**

1. **`packages/db/src/schema.ts`** — declare a coluna/tabela nova.
2. **`pnpm db:generate`** — gera `.sql` em `packages/db/migrations/`.
3. **`pnpm db:migrate`** — aplica no `data/force.sqlite`.
4. **`packages/db/src/seed.ts`** — ajuste se a coluna for `NOT NULL` (senão o seed antigo quebra).
5. **`packages/db/src/repositories/*.ts`** — ajuste se a coluna foi renomeada/removida.
6. **`pnpm db:seed`** — recarregue dados.
7. **`pnpm typecheck`** — pega qualquer consumidor (API, web) que ficou pra trás.

**Atalho de dev** (bagunçou as migrations?): apague `packages/db/migrations/` e `data/force.sqlite` e rode `db:generate → db:migrate → db:seed`. **Jamais em produção.**

### 7.2 Alterar uma query existente

1. **`packages/db/src/repositories/assets.ts`** — mexa na função (ex.: adicionar `.where`, `.orderBy`).
2. **`pnpm typecheck`** — se a **assinatura** da função mudou, a rota acusa.
3. **`apps/api/src/routes/assets.ts`** — só se a assinatura mudou.
4. **Web não muda** se o contrato HTTP for o mesmo.

### 7.3 Criar um endpoint novo

1. **`packages/db/src/repositories/*.ts`** — crie a função de query se não existir.
2. **`packages/db/src/index.ts`** — exporte se for arquivo novo.
3. **`apps/api/src/routes/assets.ts`** — adicione o handler (`assetsRoutes.get('/:id/sub-assets', ...)`).
4. **`apps/api/src/app.ts`** — só se for **arquivo de rotas novo**.
5. **Teste:** `curl http://localhost:3001/assets/a1/sub-assets`.
6. **`apps/web/src/lib/api.ts`** — tipo + função `fetchSubAssets(assetId)`.
7. **`apps/web/src/hooks/useSubAssets.ts`** — `useQuery`.
8. **Componente** — consome o hook.

### 7.4 Criar uma regra de domínio

1. **`packages/shared/src/domain/<área>.ts`** — implemente a função pura.
2. **`packages/shared/src/index.ts`** — exporte se for arquivo novo.
3. **`pnpm typecheck`** — confirma que ambos os consumidores compilam.

**Critério para ir ao shared:** a regra é pura **e** usada por API e web. Caso contrário, mantenha local no app.

### 7.5 Alterar visual / tema

1. **`apps/web/src/index.css`** — tokens do Tailwind (`--background`, `--primary`, etc.).
2. **Componente novo do shadcn:** `pnpm dlx shadcn@latest add <nome>`.
3. **`App.tsx`** e componentes próprios — layout.
4. **`vite.config.ts`** — só para alias, proxy, plugin.

### 7.6 Adicionar dependência externa

| Onde | Comando |
|---|---|
| `packages/db` | `pnpm add <lib> --filter @force/db` |
| `packages/shared` | `pnpm add <lib> --filter @force/shared` |
| `apps/api` | `pnpm add <lib> --filter @force/api` |
| `apps/web` | `pnpm add <lib> --filter @force/web` |
| raiz (tooling) | `pnpm add -D <lib> -w` |

**Dependências internas (`@force/*`):** ❌ nunca `pnpm add`; ✅ editar `package.json` com `"workspace:*"` e rodar `pnpm install`.

### 7.7 Adicionar pacote/app ao monorepo

1. Crie a pasta em `apps/<nome>` ou `packages/<nome>` com `package.json` contendo `"name": "@force/<nome>"`.
2. O `pnpm-workspace.yaml` já cobre `apps/*` e `packages/*` — nada a mudar.
3. Adicione os scripts (`dev`, `build`, `typecheck`) no `package.json` do pacote.
4. `pnpm install` na raiz.
5. Se for app, adicione ao pipeline em `turbo.json` se precisar de tasks novas.
6. Se precisar linkar em outro pacote: `"@force/<nome>": "workspace:*"` no `package.json` do consumidor + `pnpm install`.

---

## 8. Arquivos gerados vs. editáveis

| Gerado por | Como regerar | Editável à mão? |
|---|---|---|
| `packages/db/migrations/*.sql` | `pnpm db:generate` | ❌ (quebra a próxima geração) |
| `data/force.sqlite` | `pnpm db:migrate` + `pnpm db:seed` | ❌ (binário; use `db:studio`) |
| `apps/web/src/components/ui/*` | `pnpm dlx shadcn@latest add <nome>` | ⚠️ (só se realmente necessário) |
| `apps/web/src/lib/utils.ts` | manualmente | ✅ (conteúdo canônico: clsx + twMerge) |
| `node_modules/.pnpm/*`, `dist/`, `.turbo/` | `pnpm install` / build | ❌ (cache) |
| `pnpm-lock.yaml` | `pnpm install` | ❌ |

---

## 9. Checklist de integridade

Antes de commit / fechamento de fase:

```powershell
pnpm typecheck                              # 4/4 verde
pnpm dev                                    # API + web sobem
curl http://localhost:3001/health           # {"status":"ok",...}
curl http://localhost:3001/assets           # dado real voltando
# abrir http://localhost:5173               # UI renderiza
```

**Interpretação:**
- `typecheck` verde → todas as camadas estão em sincronia.
- `/health` OK → API viva.
- `/assets` OK → banco + repositório + rota funcionando.
- UI renderiza → client + hook + componentes funcionando.

Se os quatro batem, o sistema está íntegro de ponta a ponta.

---

## 10. Troubleshooting

| Sintoma | Causa provável | Solução |
|---|---|---|
| `Cannot find module '@force/x'` | dependência interna não declarada | adicionar `"@force/x": "workspace:*"` no `package.json` + `pnpm install` |
| `ERR_PNPM_PACKAGE_MANAGER_ADD_RESOLVE_LATEST` | tentou `pnpm add @force/x` | editar `package.json` à mão |
| `Missing 'packageManager' field` | raiz sem `packageManager` | adicionar `"packageManager": "pnpm@<versão>"` |
| `TS5101: Option 'baseUrl' is deprecated` | TS 6+ | remover `baseUrl` e deixar só `paths` |
| `Cannot find module 'cn'` | componente shadcn importando pacote errado | trocar `from "cn"` por `from "@/lib/utils"` |
| `Can't resolve 'shadcn/tailwind.css'` | `index.css` importa pacote removido | remover a linha; manter só `@import "tailwindcss"` |
| `SQLITE_ERROR: no such table` no seed | esqueceu migrate | `pnpm db:migrate` antes do `db:seed` |
| `ERR_MODULE_NOT_FOUND` no seed | imports sem `.js` no ESM | usar `'./client.js'`, `'./schema.js'` (mesmo que os arquivos sejam `.ts`) |
| `Cannot find module 'drizzle-orm'` no `@force/api` | API importando ORM diretamente | mover query para `repositories/` e importar de `@force/db` |
| Web mostra 500 no `/api/x` | API quebrou | ver log do `pnpm dev` e corrigir no lado da API |
| Web mostra tela em branco | erro de runtime React | abrir DevTools (F12) → Console |

---

## 11. Glossário

- **Monorepo:** repositório único contendo múltiplos pacotes/apps (`apps/` + `packages/`).
- **Workspace:** cada pacote/app do monorepo; identificado pelo `name` no `package.json`.
- **Barrel:** arquivo `index.ts` que reexporta outros; serve como porta pública do pacote.
- **Migration:** arquivo SQL versionado que altera o banco de forma reproduzível.
- **Seed:** script que popula dados iniciais/fixtures.
- **Repository (aqui):** função/módulo que encapsula queries; não confundir com repositório Git.
- **Runtime vs. CLI:** runtime é o que roda na sua app; CLI é o que roda via `pnpm db:*` (ferramenta de linha de comando).
- **Barrel do db:** `packages/db/src/index.ts`.
- **Domínio puro:** regra de negócio sem I/O (sem `db`, sem `fetch`, sem `window`).
- **Barrel do shared:** `packages/shared/src/index.ts`.
- **Pipeline do Turbo:** definição em `turbo.json` de como as tasks (`dev`, `build`, `typecheck`) se relacionam.