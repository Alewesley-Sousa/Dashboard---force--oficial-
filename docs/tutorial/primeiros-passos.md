# Primeiros passos

Ao final você terá o sistema rodando no seu computador, com um administrador criado e uma planilha importada. Leva uns 10 minutos.

**Você precisa de:** Node.js 20 ou mais novo e [pnpm](https://pnpm.io/) (a versão exata está em `packageManager` no `package.json`).

## 1. Instalar

Na pasta do projeto:

```bash
pnpm install
```

## 2. Criar o banco

```bash
pnpm db:migrate   # cria data/force.sqlite com as tabelas
pnpm db:seed      # cadastra os contratos iniciais
```

Você deve ver as migrações sendo aplicadas e, no fim, o arquivo `data/force.sqlite` criado.

## 3. Criar o primeiro administrador

```bash
pnpm usuario:criar
```

Responda: login (ex.: `maria.silva`), nome, perfil (Enter = `admin`) e a senha (digitada sem aparecer). Use uma frase longa; senhas comuns são recusadas.

## 4. Subir o sistema

```bash
pnpm dev
```

- Tela: <http://localhost:5173>
- API: <http://localhost:3001> (teste `GET /health`: deve responder `{"status":"ok"…}`)

Se a API não subir, ela diz qual variável de ambiente está errada.

## 5. Entrar e importar

1. Abra a tela e entre com o login e a senha do passo 3.
2. Vá em **Importar** e envie a planilha (`.xlsx` ou `.csv`). A importação cria o que é novo e atualiza o que já existe.
3. Abra **Ativos**, **Pneus** e **Eventos** para ver os dados, e o **Painel** para os indicadores.

## E agora?

- Criar usuários para a equipe: tela **Usuários** (só admin). O sistema gera uma senha provisória, que a pessoa troca no primeiro acesso.
- Ligar a planilha do Google para sincronizar sozinho: [guias/google-sheets.md](../guias/google-sheets.md).
- Colocar no ar para a equipe: [guias/producao.md](../guias/producao.md).
- Entender como as peças se encaixam: [explicacao/arquitetura.md](../explicacao/arquitetura.md).
