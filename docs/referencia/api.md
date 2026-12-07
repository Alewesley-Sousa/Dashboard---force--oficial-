# API

REST em Hono, porta `3001`. `GET /health` confere a API e o banco (`503` se o banco não responde).

## Convenções

- Um recurso = uma pasta em `apps/api/src/modules/<recurso>/` com `.routes.ts` (HTTP) e `.service.ts` (regra + queries).
- Erros: `AppError` → resposta `{ "error": { "code", "message", "details"? } }` com mensagem em português.
- Listagens paginadas e filtros comuns: `apps/api/src/shared/filtros.ts`.
- Ordem dos middlewares (`app.ts`): cabeçalhos de segurança → CORS → checagem de origem (anti-CSRF) → limite de corpo → autenticação → auditoria → rotas.

## Recursos montados (`apps/api/src/app.ts`)

| Recurso | Para quê |
|---|---|
| `/auth` | Login, logout, usuário logado, trocar a própria senha, política de senha |
| `/usuarios` · `/auditoria` | Gestão de usuários · trilha de auditoria (admin) |
| `/ativos` · `/sub-ativos` · `/pneus` · `/eventos` · `/contratos` | Cadastros |
| `/dashboard` | Indicadores e notificações |
| `/imports` | Importação de planilhas |
| `/sincronizacao` | Google Sheets, campos protegidos, itens ausentes |
| `/alertas` | Alertas próprios e Central |
| `/configuracoes` · `/backup` | Regras ajustáveis · backups |

## Quem pode chamar o quê

Regra única em `modules/auth/politica.ts` (sem login: `401`; perfil insuficiente: `403`).

| Exigência | Rotas |
|---|---|
| Pública | `/health`, `POST /auth/login` |
| Qualquer usuário logado | demais `/auth/*`, todos os `GET`, `GET /configuracoes`, `POST /alertas/testar` |
| Editor ou admin | `POST`/`PUT`/`PATCH`/`DELETE` nos cadastros, importação, sincronização e alertas |
| Admin | `/usuarios`, `/auditoria`, `/backup`, e alterar `/configuracoes` |

Usuário com senha provisória só alcança `/auth/eu`, `/auth/senha`, `/auth/politica-senha` e `/auth/logout` (`403 TROCAR_SENHA` no resto). Escritas exigem `Origin` autorizado. Cookie `force_sessao` (HttpOnly, SameSite=Lax); o front envia `credentials: 'include'`. Como funciona: [explicação](../explicacao/acesso-e-auditoria.md).

## Lista completa de endpoints

**Fonte da verdade:** `apps/web/src/features/api-docs/lib/catalogo.ts`. A tela **Configurações → API** usa esse catálogo e permite testar cada endpoint. Não duplique a lista aqui; atualize o catálogo ao criar ou mudar uma rota.
