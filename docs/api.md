# API

REST em Hono, porta `3001`. Teste com `GET /health`.

## Convenções

- Um recurso = uma pasta em `apps/api/src/modules/<recurso>/` com `.routes.ts` (HTTP) e `.service.ts` (regra + queries).
- Erros de negócio: `AppError` → resposta com status e mensagem em português.
- Listagens paginadas e filtros comuns: `apps/api/src/shared/filtros.ts`.
- CORS: origens em `CORS_ORIGINS` (veja [operacao.md](operacao.md)).

## Recursos montados (`apps/api/src/app.ts`)

`/imports` · `/ativos` · `/sub-ativos` · `/pneus` · `/eventos` · `/dashboard` · `/contratos` · `/backup` · `/configuracoes` · `/alertas` · `/sincronizacao`

Exemplos: `GET /alertas/central`, `POST /alertas/:id/baixas`, `GET /sincronizacao/status`, `POST /sincronizacao/mudancas/:id/aceitar` (veja [sincronizacao.md](sincronizacao.md)).

## Lista completa de endpoints

**Fonte da verdade:** `apps/web/src/features/api-docs/lib/catalogo.ts`. A tela de documentação da API usa esse catálogo e permite testar cada endpoint. Não duplique a lista aqui; atualize o catálogo ao criar ou mudar uma rota.
