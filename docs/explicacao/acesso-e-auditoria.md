# Acesso e auditoria

Como o sistema decide quem entra, o que cada pessoa pode fazer e como fica registrado. As escolhas seguem OWASP (Authentication, Session Management e Logging cheat sheets) e NIST SP 800-63B-4; os porquês estão em [decisoes/](../decisoes/). Para colocar no ar: [guias/producao.md](../guias/producao.md).

## Entrar

- Login e senha. A senha é guardada como hash **scrypt**; nunca em claro.
- A API devolve um token aleatório num cookie `force_sessao` (HttpOnly, SameSite=Lax). No banco fica **só o hash** do token (`sessoes`), então um vazamento do banco não entrega sessões.
- A resposta é a mesma para "usuário não existe" e "senha errada", e o tempo de resposta também, para não revelar quais logins existem.
- **Tentativas:** 5 falhas por login+IP ou 30 por IP em 15 minutos bloqueiam novas tentativas (429). O contador fica em memória e zera ao reiniciar a API.
- **Sessão:** cai por inatividade (padrão 120 min; Configurações → Regras) e tem um limite absoluto (`SESSAO_HORAS`, padrão 12 h). Trocar a própria senha encerra as outras sessões; o admin também pode encerrar todas as sessões de alguém.

## Senhas

- O que vale é o **tamanho** (mínimo configurável, padrão 10) e não ser previsível. Não se exige maiúscula, número ou símbolo: isso leva a `Senha@123`. A API recusa senhas comuns (`senha`, `admin`, `force`…), sequências, repetições e senhas que contêm o login ou o primeiro nome.
- Não há troca periódica obrigatória; troque quando houver suspeita de vazamento.
- **O admin não escolhe a senha dos outros.** Ao criar um usuário (ou quando ele esquece a senha), o sistema gera uma senha provisória e a mostra **uma única vez**. Ela vale por 72 h (configurável); a pessoa entra com ela e é obrigada a criar a própria antes de usar o sistema.
- Se o único admin perder a senha: `pnpm usuario:criar` com o mesmo login redefine (e reativa a conta).

## Perfis

| Perfil | Pode |
|---|---|
| `leitor` | Consultar |
| `editor` | Consultar e alterar dados (ativos, pneus, eventos, importar, sincronizar) |
| `admin` | Tudo, incluindo Usuários, Auditoria, Backup e alterar Configurações |

A regra está em um lugar só, uma função pura: `apps/api/src/modules/auth/politica.ts`. Nunca fica sem administrador ativo, e ninguém desativa nem muda o perfil da própria conta.

## Proteções da API

- **CSRF:** escritas só passam com `Origin` autorizado (`CORS_ORIGINS` ou o mesmo host da API); `Sec-Fetch-Site: cross-site` sem origem é recusado.
- Cabeçalhos de segurança em todas as respostas. HSTS e TLS ficam no proxy.
- Tamanho máximo do corpo das requisições.

## Auditoria

Toda alteração (POST/PUT/PATCH/DELETE), login, falha de login, saída, troca de senha, acesso negado por falta de permissão e exportação da própria trilha vira um registro: quem, quando (UTC), de qual IP, qual rota, o resultado e um resumo em português (`auditoria/descrever.ts`).

- **Não grava** corpo de requisição, senhas, tokens nem conteúdo de planilha. Quebras de linha são removidas dos textos, para ninguém forjar registros.
- **Integridade:** cada registro guarda o hash do anterior. **Auditoria → Verificar integridade** aponta o primeiro registro alterado ou removido do meio da sequência. Limite: apagar só os registros mais recentes não é detectável sem uma cópia externa; por isso exporte o CSV de tempos em tempos e guarde fora da máquina.
- **Retenção:** Configurações → Regras → Auditoria (padrão 365 dias; `0` = nunca apagar). A limpeza roda a cada 6 horas e também fica registrada. Antes de reduzir o prazo, exporte. Se houver obrigação legal ou contratual específica, ela manda.
- **Exportação:** CSV com os filtros da tela (até 50 mil linhas); também é auditada.

## O que ainda não existe

- Segundo fator (MFA). É o próximo passo natural se o acesso sair da rede interna.
- "Antes e depois" dos campos alterados e registro de leituras (deliberado: enche a tabela e o OWASP recomenda não registrar demais).
