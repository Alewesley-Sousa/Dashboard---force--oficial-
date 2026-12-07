# Produção

Checklist para sair do computador de desenvolvimento. Detalhes de variáveis em `apps/api/.env.example`.

## Primeiro acesso

1. `pnpm db:migrate` (cria as tabelas de usuários, sessões e auditoria).
2. `pnpm usuario:criar` (cria o primeiro administrador; pede a senha no terminal sem mostrá-la). Rodar de novo com um login existente redefine a senha dele.
3. Entre pela tela de login. Em **Usuários** (só admin) você informa nome, login e perfil; o sistema gera uma senha provisória e mostra **uma única vez** (com botão de copiar). A pessoa entra com ela (vale por 72 horas, ajustável) e é obrigada a criar uma senha própria.
4. **Esqueceu a senha?** Em Usuários → editar → *Gerar nova senha provisória*. As sessões abertas da pessoa são encerradas. Se for o único admin, use `pnpm usuario:criar` com o mesmo login.

## Perfis

| Perfil | Pode |
|---|---|
| admin | tudo, incluindo Usuários, Auditoria e Backup |
| editor | ver e alterar dados (ativos, pneus, eventos, importar, sincronizar) |
| leitor | só consultar |

Configurações são visíveis a todos, mas só o admin altera.

## Senhas e sessões

Seguem NIST SP 800-63B-4 e OWASP. Ajustáveis em Configurações → Regras → *Acesso e senhas*:

- **Tamanho mínimo** (padrão 10; 15 ou mais é o recomendado quando a senha é o único fator). Não se exige maiúscula/símbolo: isso leva a "Senha@123". Em vez disso, o sistema recusa senhas previsíveis (lista de senhas e bases comuns, sequências, repetições, e senhas que contêm o login ou o nome) e orienta a usar frases longas.
- **Sem troca periódica obrigatória:** NIST e OWASP desaconselham; troque quando houver suspeita de vazamento.
- **Inatividade:** a sessão cai após 120 minutos parada (0 desliga). Há também um limite absoluto (`SESSAO_HORAS`, padrão 12).
- **Senha provisória:** vale 72 horas; vencida, o admin gera outra.
- **Admin:** em Usuários vê quantas sessões cada pessoa tem abertas e pode encerrá-las todas (celular perdido, desligamento). Trocar a própria senha encerra as outras sessões.
- Limite de tentativas: 5 por login+IP e 30 por IP em 15 minutos (em memória).
- Ainda não há segundo fator (MFA); é o próximo passo natural se o acesso sair da rede interna.

## Auditoria

Registra toda alteração (POST/PUT/PATCH/DELETE), login, falha de login, saída, troca de senha, **acesso negado** por falta de permissão e **exportação** da própria trilha, sempre com usuário, horário (UTC), IP, resultado e um resumo em português. Corpo das requisições e senhas nunca são gravados, e quebras de linha são removidas dos textos para ninguém forjar registros.

- **Retenção:** Configurações → Regras → Auditoria (padrão 365 dias; 0 = nunca apagar). A limpeza roda sozinha a cada 6 horas e também é registrada. Antes de reduzir o prazo, exporte em CSV. O prazo certo depende da sua necessidade; para investigar incidentes, um ano ou mais costuma ser o usual. Se a empresa tiver obrigação legal ou contratual específica, siga-a.
- **Integridade:** cada registro guarda o hash do anterior. Em **Auditoria → Verificar integridade** o sistema aponta o primeiro registro alterado ou removido do meio da sequência. Limite: quem apagar só os registros mais recentes não é detectado sem uma cópia externa; por isso exporte o CSV periodicamente e guarde fora da máquina.
- **Exportar CSV:** respeita os filtros da tela (até 50 mil linhas).
- Consulta em **Auditoria** (só admin).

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
