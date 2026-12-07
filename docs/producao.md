# Produção

Checklist para sair do computador de desenvolvimento. Detalhes de variáveis em `apps/api/.env.example`.

## Primeiro acesso

1. `pnpm db:migrate` (cria as tabelas de usuários, sessões e auditoria).
2. `pnpm usuario:criar` (cria o primeiro administrador; pede a senha no terminal sem mostrá-la). Rodar de novo com um login existente redefine a senha dele.
3. Entre pela tela de login. Em **Usuários** (só admin) você informa nome, login e perfil; o sistema gera uma senha provisória e mostra **uma única vez** (com botão de copiar). A pessoa entra com ela e é obrigada a criar uma senha própria: mínimo 8 caracteres, com maiúscula, minúscula, número e símbolo.
4. **Esqueceu a senha?** Em Usuários → editar → *Gerar nova senha provisória*. As sessões abertas da pessoa são encerradas. Se for o único admin, use `pnpm usuario:criar` com o mesmo login.

## Perfis

| Perfil | Pode |
|---|---|
| admin | tudo, incluindo Usuários, Auditoria e Backup |
| editor | ver e alterar dados (ativos, pneus, eventos, importar, sincronizar) |
| leitor | só consultar |

Configurações são visíveis a todos, mas só o admin altera.

## Auditoria

Toda alteração (POST/PUT/PATCH/DELETE), login, falha de login, saída e troca de senha é gravada com usuário, horário, IP, resultado e um resumo em português. O corpo das requisições e as senhas nunca são gravados. Consulta em **Auditoria** (só admin).

## Rede

- **Mesma origem:** sirva o `apps/web/dist` e a API pelo mesmo endereço (proxy reverso encaminhando `/api` ou as rotas da API). Assim o cookie de sessão e a checagem de Origin funcionam sem ajustes.
- **HTTPS:** termine o TLS no proxy (HSTS também fica lá). Sem HTTPS, a senha trafega em texto puro na rede.
- **`HOST=127.0.0.1`** com o proxy na mesma máquina, para a API não ficar exposta direto na rede. Se o proxy for próprio, `CONFIAR_PROXY=true`.
- Se a web ficar em outro endereço, liste-o em `CORS_ORIGINS`.
- Libere no firewall só as portas do proxy.

## Operação

- Rode a API como serviço (reinício automático) e mantenha **uma única instância** (SQLite e agendadores).
- Atualizar: `git pull`, `pnpm install`, `pnpm db:migrate`, build da web, reiniciar a API.
- Backups ficam no mesmo disco por padrão: copie periodicamente para fora da máquina.
- A API não inicia com configuração inválida (porta, CORS, intervalos); a mensagem diz qual variável corrigir. `/health` confirma que o banco responde.

## Pendências conhecidas

- A biblioteca `xlsx` (0.18.5) tem vulnerabilidades sem correção no npm; importe só planilhas de fontes confiáveis até migrar.
- Bloqueio de tentativas de login fica em memória (zera ao reiniciar a API).
