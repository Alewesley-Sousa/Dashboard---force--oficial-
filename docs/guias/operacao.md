# Operação

Tarefas do dia a dia. Para colocar no ar: [producao.md](producao.md). Variáveis: [referência](../referencia/variaveis-de-ambiente.md).

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | API (`:3001`) e web (`:5173`) em desenvolvimento |
| `pnpm build` | Build de todos os pacotes |
| `pnpm typecheck` | Checagem de tipos |
| `pnpm test` | Testes: domínio e schemas (`shared`); sincronização, login e auditoria (`api`) |
| `pnpm lint` | Lint (hoje só o `web` tem configuração) |
| `pnpm db:migrate` | Aplica migrações. **Rode depois de todo `git pull`** |
| `pnpm db:seed` · `db:generate` · `db:studio` | Contratos iniciais · gerar migração · inspecionar o banco ([banco-de-dados](../referencia/banco-de-dados.md)) |
| `pnpm db:reset` | Apaga os dados após confirmação digitada (`--tudo` inclui Configurações); tabelas e migrações ficam |
| `pnpm usuario:criar` | Cria um usuário pelo terminal ou, se o login já existe, redefine a senha e reativa a conta |

## Atualizar uma instalação

```bash
git pull
pnpm install
pnpm db:migrate
pnpm build        # só em produção
# reinicie a API
```

## Usuários

Pela tela **Usuários** (só admin): criar, mudar perfil, desativar e reativar (botão de liga/desliga na lista; bolinha verde = ativo, vermelha = inativo), gerar nova senha provisória (quem esqueceu a senha) e encerrar sessões. Se **ninguém** consegue entrar (por exemplo, o único admin esqueceu a senha), use `pnpm usuario:criar` com o mesmo login. Como funciona: [explicação](../explicacao/acesso-e-auditoria.md).

## Backup e restauração

- **Automático:** a API copia o banco no intervalo configurado (a primeira logo após iniciar), sem parar nada. Em Configurações → Backup: listar, baixar e criar na hora. Backups manuais nunca são apagados sozinhos.
- **Manual:** pare a API e copie `data/force.sqlite` (e `-wal`/`-shm`, se existirem).
- **Restaurar:** pare a API, substitua `data/force.sqlite` pelo backup e apague os `-wal`/`-shm`.
- Guarde também uma cópia **fora do computador**: os backups ficam no mesmo disco do banco.

## Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| A API não sobe e lista variáveis | `.env` com valor inválido | Corrigir o que a mensagem aponta |
| `no such table` | Migração não aplicada | `pnpm db:migrate` |
| Tela de login volta sozinha | Sessão expirou (inatividade ou limite de horas) | Entrar de novo |
| "Muitas tentativas de login" (429) | Bloqueio temporário de 15 min | Aguardar, ou reiniciar a API |
| "Senha provisória venceu" | Passou o prazo da senha provisória | Admin gera outra em Usuários |
| Erro de CORS ou escrita recusada (403) | Origem do frontend não autorizada | Ajustar `CORS_ORIGINS` |
| Web não alcança a API em produção | Build feito com `VITE_API_URL` errada | Refazer `pnpm build` (padrão `/api`) |
| `Cannot find module '@force/x'` | Dependência interna não declarada | `"@force/x": "workspace:*"` no `package.json` + `pnpm install` |
