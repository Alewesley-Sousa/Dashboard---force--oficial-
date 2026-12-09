# Colocar em produção

Checklist para sair do computador de desenvolvimento. Por que cada item existe: [explicação](../explicacao/acesso-e-auditoria.md) e [ADR 0001](../decisoes/0001-sqlite-como-banco.md).

## 1. Primeiro acesso

1. `pnpm db:migrate`
2. `pnpm usuario:criar` (primeiro administrador).
3. Entre pela tela de login e crie os demais usuários em **Usuários**: o sistema gera a senha provisória (mostrada uma vez); a pessoa troca no primeiro acesso.

## 2. Subir (um único processo)

```bash
pnpm install --frozen-lockfile
pnpm build   # gera apps/web/dist e confere os tipos da API
pnpm start   # API + web: http://servidor:3001  (API em /api)
```

Com `apps/web/dist` presente, `pnpm start` entrega a web em `/` e a API em `/api`, na mesma origem (cookie e anti-CSRF funcionam sem ajustes). Sem o build, sobe só a API. Os pacotes do workspace exportam `.ts`, por isso a API roda via `tsx` (não use `node dist/server.js`). `WEB_DIST` aponta para outra pasta de build.

## 3. Rede e operação

- **HTTPS:** termine o TLS num proxy na frente (receita abaixo; HSTS também fica lá). Sem HTTPS, a senha trafega em texto puro.
- **Com proxy:** `HOST=127.0.0.1` e `CONFIAR_PROXY=true`; libere no firewall só as portas do proxy.
- **Web em outro endereço:** liste-o em `CORS_ORIGINS` e gere o build com `VITE_API_URL=http://servidor:3001`.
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

Ajuste caminhos e usuário. Rode `pnpm build` antes. No `apps/api/.env`: `HOST=127.0.0.1`, `CONFIAR_PROXY=true`.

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
    reverse_proxy 127.0.0.1:3001
}
```

Depois: `sudo systemctl enable --now force-api caddy`. Teste: `curl -k https://force.local/api/health`.

## Receita: publicar sob subcaminho (ex.: `empresa.com.br/gestao-ativos`)

1. Build com o prefixo (a API fica em `<prefixo>/api`):
   ```bash
   VITE_BASE=/gestao-ativos VITE_API_URL=/gestao-ativos/api pnpm build
   ```
2. No `apps/api/.env`: `HOST=127.0.0.1`, `CONFIAR_PROXY=true` e `CAMINHO_PUBLICO=/gestao-ativos` (o cookie de login passa a valer só nesse caminho, sem vazar para outros sistemas do domínio).
3. Nginx, dentro do `server` com TLS. O `/` final no `proxy_pass` é o que remove o prefixo antes de chegar à API:
   ```nginx
   location = /gestao-ativos { return 301 /gestao-ativos/; }
   location /gestao-ativos/ {
       proxy_pass http://127.0.0.1:3001/;
       proxy_set_header Host $host;
       proxy_set_header X-Real-IP $remote_addr;
       proxy_set_header X-Forwarded-For $remote_addr;
       proxy_set_header X-Forwarded-Proto $scheme;
       client_max_body_size 50m;
   }
   ```
   Não é preciso configurar CORS: web e API ficam na mesma origem.
4. `sudo nginx -t && sudo systemctl reload nginx`, reinicie a API e abra `https://empresa.com.br/gestao-ativos/`.

Trocar o prefixo exige refazer o build. Em desenvolvimento (`pnpm dev`) nada muda.
