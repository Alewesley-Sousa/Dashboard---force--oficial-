# Variáveis de ambiente

Lidas de `apps/api/.env` ao iniciar a API (copie `apps/api/.env.example`). Variáveis já definidas no terminal têm prioridade. O `.env` não vai para o Git. **Reinicie a API depois de alterar.** Se algum valor for inválido, a API não sobe e diz qual corrigir (`apps/api/src/shared/ambiente.ts`).

## API

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3001` | Porta da API (1–65535) |
| `HOST` | todas as interfaces | Endereço de escuta. Em produção, `127.0.0.1` atrás do proxy |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origens do frontend autorizadas, separadas por vírgula, **sem barra final**. Também liberam escritas na checagem anti-CSRF |
| `CAMINHO_PUBLICO` | vazio | Subcaminho público do app (ex.: `/gestao-ativos`). Só restringe o cookie de sessão a ele; o proxy remove o prefixo antes de repassar |
| `VITE_BASE` | vazio | Build da web sob subcaminho (ex.: `/gestao-ativos`). Combine com `VITE_API_URL=/gestao-ativos/api` |
| `CONFIAR_PROXY` | `false` | `true` só atrás de proxy próprio: usa `X-Forwarded-For`/`Host` para o IP e a checagem de origem |
| `DATABASE_PATH` | `<repo>/data/force.sqlite` | Arquivo SQLite (API, seed e CLI do Drizzle) |
| `APP_TIMEZONE` | `America/Sao_Paulo` | Fuso inicial (depois, ajuste em Configurações → Regras) |

## Sessão

| Variável | Padrão | Uso |
|---|---|---|
| `SESSAO_HORAS` | `12` | Duração **máxima** da sessão (1–72). O limite por inatividade é ajustado em Configurações → Regras |

## Backup

| Variável | Padrão | Uso |
|---|---|---|
| `BACKUP_DIR` | `<pasta do banco>/backups` | Onde ficam os backups |
| `BACKUP_INTERVALO_HORAS` | `24` | Valor inicial (`0` desliga); depois ajuste em Configurações → Regras |
| `BACKUP_MANTER` | `14` | Valor inicial de backups automáticos mantidos |

## Google Sheets (opcional)

| Variável | Uso |
|---|---|
| `GOOGLE_SHEET_ID` | ID (ou URL) da planilha |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | Caminho do JSON da conta de serviço (fora do repositório) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Alternativa: o conteúdo do JSON |
| `GOOGLE_SYNC_INTERVALO_MINUTOS` | Sincroniza a cada N minutos (mínimo 5; `0` ou vazio desliga) |

Passo a passo: [guias/google-sheets.md](../guias/google-sheets.md).

## Frontend

| Variável | Onde | Uso |
|---|---|---|
| `VITE_API_URL` | `apps/web/.env.development` / `.env.production` | URL da API usada no build. Dev: `http://localhost:3001`. Produção: `/api` (servidor único); defina outra só se a API ficar em outro endereço |
| `WEB_DIST` | `apps/api/.env` | Pasta do build da web que a API serve (padrão `apps/web/dist`) |

## O que vira configuração na tela

Limites de sulco e DOT, prazos, fuso, backup, retenção da auditoria e regras de senha e sessão ficam em **Configurações → Regras** (banco de dados), não em variáveis. Lista: [regras-de-negocio.md](regras-de-negocio.md).
