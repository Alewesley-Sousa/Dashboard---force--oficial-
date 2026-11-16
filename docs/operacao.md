# Operação

## Primeira execução

```bash
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev          # web http://localhost:5173 · API http://localhost:3001
```

Requisitos: Node 20+ e pnpm (versão em `packageManager` do `package.json`).

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | API e web em desenvolvimento |
| `pnpm build` | Build de todos os pacotes |
| `pnpm typecheck` | Checagem de tipos |
| `pnpm test` | Testes (regras de domínio e schemas do `shared`) |
| `pnpm lint` | Lint (hoje só o `web` tem configuração) |
| `pnpm db:*` | `generate`, `migrate`, `seed`, `studio` (veja [banco-de-dados.md](banco-de-dados.md)) |

## Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3001` | Porta da API |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origens do frontend autorizadas (separadas por vírgula) |
| `DATABASE_PATH` | `<repo>/data/force.sqlite` | Arquivo SQLite (API, seed e CLI do Drizzle) |
| `BACKUP_DIR` | `<pasta do banco>/backups` | Onde ficam os backups |
| `BACKUP_INTERVALO_HORAS` | `24` | Padrão inicial (`0` desliga); depois ajuste em Configurações → Regras |
| `BACKUP_MANTER` | `14` | Padrão inicial de backups automáticos mantidos |
| `VITE_API_URL` | `http://localhost:3001` em dev | URL da API no frontend. **Obrigatória no build de produção** |

O projeto não lê `.env` sozinho: defina no terminal ou use `node --env-file`.

## Backup e restauração

- **Automático:** a API copia o banco no intervalo configurado (a primeira logo após iniciar), sem parar nada. Em Configurações → Backup: listar, baixar, criar na hora. Backups manuais nunca são apagados sozinhos.
- **Manual:** pare a API e copie `data/force.sqlite` (e `-wal`/`-shm`, se existirem).
- **Restaurar:** pare a API, substitua `data/force.sqlite` pelo backup e apague os `-wal`/`-shm`.
- Guarde também uma cópia fora do computador.

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `no such table` | migração não aplicada | `pnpm db:migrate` |
| Web não alcança a API em produção | `VITE_API_URL` ausente no build | definir e refazer o build |
| Erro de CORS | origem não listada | ajustar `CORS_ORIGINS` |
| `Cannot find module '@force/x'` | dependência interna não declarada | `"@force/x": "workspace:*"` no `package.json` + `pnpm install` |
