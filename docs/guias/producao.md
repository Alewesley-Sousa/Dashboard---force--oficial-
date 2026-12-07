# Colocar em produção

Checklist para sair do computador de desenvolvimento. Por que cada item existe: [explicação](../explicacao/acesso-e-auditoria.md) e [ADR 0001](../decisoes/0001-sqlite-como-banco.md).

## 1. Primeiro acesso

1. `pnpm db:migrate`
2. `pnpm usuario:criar` (primeiro administrador).
3. Entre pela tela de login e crie os demais usuários em **Usuários**: o sistema gera a senha provisória (mostrada uma vez); a pessoa troca no primeiro acesso.

## 2. Rede

- **Mesma origem:** sirva o `apps/web/dist` e a API pelo mesmo endereço (proxy reverso). O cookie de sessão e a checagem anti-CSRF funcionam sem ajustes. Se a web ficar em outro endereço, liste-o em `CORS_ORIGINS` e defina `VITE_API_URL` no build.
- **HTTPS:** termine o TLS no proxy (HSTS também fica lá). Sem HTTPS, a senha trafega em texto puro.
- **`HOST=127.0.0.1`** com o proxy na mesma máquina, para a API não ficar exposta direto. Proxy próprio: `CONFIAR_PROXY=true`.
- Libere no firewall só as portas do proxy.

## 3. Operação

- Build da web: `pnpm --filter @force/web build` (gera `apps/web/dist`). Suba a API com `pnpm start` (executa o TypeScript via `tsx`; os pacotes do workspace exportam `.ts`, então `node dist/server.js` não funciona).
- A API não serve a web: o proxy entrega `apps/web/dist` e encaminha a API. Se a API ficar atrás de um prefixo (ex.: `/api`), use `VITE_API_URL=/api` no build e remova o prefixo no proxy.
- Rode a API como serviço (reinício automático) e mantenha **uma única instância**.
- Atualização: [operacao.md](operacao.md#atualizar-uma-instalação).
- Copie backups e a exportação da auditoria (CSV) periodicamente para **fora da máquina**.

## 4. Ajustes recomendados em Configurações → Regras

- Tamanho mínimo da senha (padrão 10; 15 ou mais se a senha for o único fator).
- Limite de inatividade da sessão e retenção da auditoria (padrão 365 dias; se houver obrigação legal ou contratual, ela manda).

## Pendências conhecidas

- `xlsx` 0.18.5 tem vulnerabilidades sem correção no npm: importe só planilhas de fontes confiáveis até migrar.
- Sem segundo fator (MFA) e com o bloqueio de tentativas só em memória.

## Receita: VM Linux (systemd + Caddy)

Ajuste caminhos e usuário. Build da web com `VITE_API_URL=/api pnpm --filter @force/web build`. No `apps/api/.env`: `HOST=127.0.0.1`, `CONFIAR_PROXY=true`.

`/etc/systemd/system/force-api.service`:

```ini
[Unit]
Description=Force API
After=network.target

[Service]
User=force
WorkingDirectory=/opt/force
ExecStart=/usr/bin/env pnpm start
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

`/etc/caddy/Caddyfile` (`tls internal` gera certificado próprio; os navegadores precisam confiar na CA do Caddy):

```
force.local {
    tls internal
    handle_path /api/* {
        reverse_proxy 127.0.0.1:3001
    }
    handle {
        root * /opt/force/apps/web/dist
        try_files {path} /index.html
        file_server
    }
}
```

Depois: `sudo systemctl enable --now force-api caddy`. Teste: `curl -k https://force.local/api/health`.
