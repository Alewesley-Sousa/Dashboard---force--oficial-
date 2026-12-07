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
| `pnpm test` | Testes (domínio e schemas do `shared`; sincronização da `api`) |
| `pnpm lint` | Lint (hoje só o `web` tem configuração) |
| `pnpm db:*` | `generate`, `migrate`, `seed`, `studio` (veja [banco-de-dados.md](banco-de-dados.md)) |
| `pnpm db:reset` | Apaga os dados após confirmação digitada (`--tudo` inclui Configurações); tabelas e migrações ficam |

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

### Sincronização com o Google Sheets (opcional)

| Variável | Uso |
|---|---|
| `GOOGLE_SHEET_ID` | ID (ou URL) da planilha no Google Drive |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | Caminho do JSON da conta de serviço (fora do repositório) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | Alternativa: o conteúdo do JSON, útil em servidores |
| `GOOGLE_SYNC_INTERVALO_MINUTOS` | Sincronização automática a cada N minutos (mínimo 5). `0` ou vazio desliga |

Funcionamento (campos rígidos, itens ausentes, agendador): [sincronizacao.md](sincronizacao.md).

Passo a passo: no Google Cloud, crie um projeto, ative a **Google Drive API**, crie uma **conta de serviço** e baixe a chave JSON. Compartilhe a planilha, como *leitor*, com o e-mail da conta (`client_email` do JSON). A tela **Importar** passa a mostrar "Sincronizar agora", que baixa a planilha como `.xlsx` e roda a mesma importação do envio manual (que continua disponível). Nunca versione o JSON da conta.

Com `GOOGLE_SYNC_INTERVALO_MINUTOS` definido, o servidor sincroniza sozinho (reinicie a API após mudar). O que sumiu da planilha e as mudanças em campos rígidos aparecem na tela **Sincronização** e nas notificações.

A API lê o arquivo **`apps/api/.env`** ao iniciar (se existir). Copie `apps/api/.env.example` para `apps/api/.env` e preencha; ele não vai para o Git. Variáveis já definidas no terminal têm prioridade sobre o arquivo. O frontend usa `apps/web/.env.development` (só `VITE_API_URL`).

## Login e usuários

Todas as rotas (exceto `/health` e `/auth/login`) exigem login. Primeiro administrador: `pnpm usuario:criar`. Detalhes de perfis, auditoria e rede em [producao.md](producao.md). Variáveis novas: `HOST`, `SESSAO_HORAS`, `CONFIAR_PROXY`.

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
