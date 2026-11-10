# FORCE Dashboard

Dashboard de gestão de frota (ativos, sub-ativos, pneus e eventos) com importação de planilhas.

Monorepo com **pnpm + Turborepo**:

| Pacote | Caminho | Função |
|---|---|---|
| `@force/api` | `apps/api` | API REST (Hono) |
| `@force/web` | `apps/web` | Frontend (React + Vite + Tailwind) |
| `@force/db` | `packages/db` | Schema, migrations e conexão SQLite (Drizzle) |
| `@force/shared` | `packages/shared` | Regras de domínio e schemas Zod usados por API e web |

## Requisitos

- Node.js 20 ou superior
- pnpm (a versão exata está em `packageManager` no `package.json`)

## Primeira execução

```bash
pnpm install
pnpm db:migrate   # cria data/force.sqlite com as tabelas
pnpm db:seed      # cadastra os contratos iniciais
pnpm dev          # sobe API e web juntos
```

- Web: http://localhost:5173
- API: http://localhost:3001 (teste com `GET /health`)

Ativos, sub-ativos, pneus e eventos entram pela tela **Importar** (planilha `.xlsx` ou `.csv`) ou pelos formulários.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | API e web em modo desenvolvimento |
| `pnpm build` | Build de todos os pacotes |
| `pnpm typecheck` | Checagem de tipos em todos os pacotes |
| `pnpm test` | Testes (hoje: regras de domínio e schemas de `@force/shared`) |
| `pnpm lint` | Lint (hoje só o `web` tem configuração) |
| `pnpm db:generate` | Gera uma migration a partir de `packages/db/src/schema.ts` |
| `pnpm db:migrate` | Aplica as migrations no banco |
| `pnpm db:seed` | Popula os contratos iniciais |
| `pnpm db:studio` | Abre o Drizzle Studio para inspecionar o banco |

## Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3001` | Porta da API |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Origens do frontend autorizadas pela API (lista separada por vírgula) |
| `BACKUP_DIR` | `<pasta do banco>/backups` | Onde ficam os backups |
| `BACKUP_INTERVALO_HORAS` | `24` | Padrão inicial do intervalo do backup (`0` desliga). Depois, ajuste em Configurações → Regras |
| `BACKUP_MANTER` | `14` | Padrão inicial de quantos backups automáticos manter (ajustável na tela) |
| `DATABASE_PATH` | `<repo>/data/force.sqlite` | Arquivo SQLite (API, seed e CLI do Drizzle) |
| `VITE_API_URL` | `http://localhost:3001` em dev (`apps/web/.env.development`) | URL da API no frontend. **Obrigatória no build de produção**: o cliente chama a API direto, sem o proxy do Vite |

O projeto não carrega arquivos `.env` sozinho: defina as variáveis no terminal, ou use `node --env-file`.

## Backup

Todo o dado está em um único arquivo SQLite. Para copiar, pare a API e copie `data/force.sqlite` (e os arquivos `-wal` e `-shm`, se existirem). O banco **não** é versionado no git.

**Backup automático:** a API cria uma cópia do banco a cada 24 h por padrão, ajustável em Configurações → Regras (a primeira logo após iniciar) em `data/backups/`, sem precisar parar nada. Em Configurações → Backup dá para ver a lista, baixar e fazer um backup na hora. Backups manuais nunca são apagados sozinhos. Para restaurar: pare a API e substitua `data/force.sqlite` pelo backup (apague os `-wal`/`-shm`). Guarde também uma cópia fora do computador (pen drive, nuvem).

## Estrutura da API

Cada recurso fica em `apps/api/src/modules/<recurso>/`, com `<recurso>.routes.ts` (HTTP) e `<recurso>.service.ts` (regras e queries). Erros de negócio usam `AppError` (`apps/api/src/shared/errors.ts`).

## Documentação

- `arquitetura.md` — fluxo de dados e receitas operacionais (parcialmente desatualizado, veja o aviso no topo).
- `documentação.md` — planejamento e roadmap originais (rascunho).


## Regras e alertas ajustáveis

Em **Configurações → Regras** o dono ajusta, sem mexer no código: limites de sulco (crítico/atenção), idade do DOT (atenção/vencido), antecedência dos alertas de prazo de evento, dias para a Lixeira considerar um item antigo, fuso horário e backup (intervalo e quantidade). Os valores padrão ficam em `packages/shared/src/domain/configuracoes.ts`; o que for salvo na tela vai para a tabela `configuracoes`. Alterar os dias da Lixeira pede digitar uma frase de confirmação.

Em **Configurações → Alertas** é possível criar alertas próprios por condições (ex.: "Pneu · sulco < 4 mm **e** sem veículo"). Os campos disponíveis por tipo de item ficam em `packages/shared/src/domain/alertas.ts`. Alertas ativos aparecem no painel de notificações.

Um alerta pode olhar para **campos de outras tabelas** (ex.: ativo → pneus críticos, pneu → classe do veículo, evento → contrato do ativo; o tipo "Contrato" resume ativos parados, pneus críticos e eventos atrasados por contrato) e ter uma **mensagem própria com variáveis**, como `Veículo {item} tem {pneus_criticos} pneu(s) crítico(s)`.

A **Central de alertas** (`/alertas`) lista todos os itens que cada alerta está pegando. Cada item pode ser *adiado* (1, 7 ou 30 dias) ou marcado como *tratado*; adiados e tratados saem do sino. "Tratado" se limpa sozinho quando o item deixa de bater na regra, e adiamentos voltam ao vencer.

Contratos são editáveis em **Configurações → Constantes**.

Depois de atualizar o código, rode `pnpm db:migrate` para criar as tabelas novas (`configuracoes`, `alertas_regras` e `alertas_baixas`).
