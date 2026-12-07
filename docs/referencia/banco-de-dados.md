# Banco de dados

SQLite (`better-sqlite3`) com Drizzle. Fonte da verdade: `packages/db/src/schema.ts`.

## Tabelas

| Grupo | Tabelas |
|---|---|
| Cadastros | `contratos` · `ativos` · `sub_ativos` · `pneus` · `eventos` |
| Regras e alertas | `configuracoes` · `alertas_regras` · `alertas_baixas` (única por `alerta_id` + `item`) |
| Sincronização | `sincronizacoes` (histórico) · `itens_ausentes` (única por entidade + código) · `mudancas_pendentes` (única por entidade + código + campo) |
| Acesso | `usuarios` · `sessoes` · `auditoria` ([explicação](../explicacao/acesso-e-auditoria.md)) |

Ativos, sub-ativos, pneus e eventos usam exclusão lógica (`excluido_em`).

## Migrações

Ficam em `packages/db/migrations/` (SQL + `meta/` com snapshots e `_journal.json`).

```bash
pnpm db:generate   # gera a migração a partir do schema.ts
pnpm db:migrate    # aplica no banco
pnpm db:seed       # contratos iniciais
pnpm db:studio     # inspecionar
pnpm db:reset      # limpa os dados (pede confirmação; --tudo apaga também as configurações)
```

Regras:
- **Nunca edite uma migração já aplicada**; crie outra.
- Migrações escritas à mão (como `0004` a `0009`) precisam de snapshot em `meta/` e entrada no `_journal.json`.
- Depois de atualizar o código (`git pull`), rode `pnpm db:migrate`.

## Arquivo do banco

Padrão `<repo>/data/force.sqlite`, alterável por `DATABASE_PATH`. Não é versionado no git. Backup e restauração: [guias/operacao.md](../guias/operacao.md).

## Acesso e auditoria

- `usuarios`: login único, `senha_hash` (scrypt), `perfil`, `ativo`, `trocar_senha`, `provisoria_expira_em`, `ultimo_login_em`.
- `sessoes`: só o hash do token, `expira_em` e `ultimo_uso_em`; apagada junto com o usuário.
- `auditoria`: uma linha por evento (quando, usuário, evento, rota, status, IP, resumo), sem corpo de requisição. `hash_anterior`/`hash` formam a corrente de integridade.
