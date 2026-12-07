# Contribuindo

## Antes de abrir o commit

```bash
pnpm typecheck && pnpm test && pnpm lint
```

O CI (`.github/workflows/ci.yml`) roda `typecheck` e `test` a cada push e bloqueia se falharem; o `lint` roda mas não bloqueia por enquanto. O `lint` do `web` ainda tem pendências antigas (principalmente `setState` dentro de `useEffect` e `any`). Não deixe o número subir; ao mexer em um arquivo, corrija o que for dele.

Mudou comportamento? **Atualize a doc no mesmo commit** (e o catálogo de API, se mexeu em rota). Onde escrever cada coisa está em [Documentação](#documentação).

## Receitas

**Novo campo em uma entidade**
1. `packages/db/src/schema.ts` → `pnpm db:generate` → `pnpm db:migrate`.
2. Schema Zod em `packages/shared/src/schemas/`.
3. Service e rota em `apps/api/src/modules/<recurso>/`.
4. Tipo e hook em `apps/web/src/features/<recurso>/hooks/`, depois formulário e tabela.
5. Se o campo deve valer em alertas, adicione em `ENTIDADES` (`shared/domain/alertas.ts`).

**Novo endpoint**
1. Função no `<recurso>.service.ts`; handler no `<recurso>.routes.ts` (só valida e chama o service).
2. Rota nova de recurso? Monte em `apps/api/src/app.ts`.
3. **Permissão:** confira em `modules/auth/politica.ts` quem pode chamar (por padrão, GET = qualquer logado; escrita = editor; `/usuarios`, `/auditoria`, `/backup` = admin).
4. **Auditoria:** escritas são registradas sozinhas; para um texto bom, acrescente a rota em `modules/auditoria/descrever.ts`.
5. Registre no `features/api-docs/lib/catalogo.ts`.
6. Web: tipo da resposta e `apiFetch` dentro do hook em `features/<recurso>/hooks` (sem arquivo central de endpoints).

**Nova regra de negócio**
1. Função pura em `packages/shared/src/domain/<área>.ts` (exporte pelo `index.ts`).
2. Teste em `domain.test.ts` ou `regras.test.ts`.
3. Limite ajustável pelo dono? Inclua em `configuracoes.ts`, não como constante solta.

**Novo alerta pronto (modelo)**: `apps/web/src/features/configuracoes/components/modelos-alerta.ts`.

**Dependência**: `pnpm add <lib> --filter @force/<pacote>`. Dependências internas: `"@force/x": "workspace:*"` no `package.json`.

## Convenções de código

- Domínio em português (`Ativo`, `Evento`); evite `data`, `item`, `obj` genéricos.
- Condição com nome: `eventoEncerrado(status)` em vez de regex solta.
- Padrão visual repetido 3+ vezes vira componente.
- Comentário explica o **porquê**, não o quê.
- Arquivo acima de ~300 linhas: pergunte o que dá para extrair (aviso, não regra).
- **Não remova** logs de auditoria, validações ou mensagens de erro ao "limpar" código: elas carregam regra e rastreabilidade.
- Tailwind mobile-first; veja [frontend.md](../referencia/frontend.md).

## Documentação

Modelo [Diátaxis](https://diataxis.fr/): cada página tem um propósito. Antes de escrever, descubra o tipo:

| Quero… | Pasta | Estilo |
|---|---|---|
| Ensinar alguém do zero, com resultado garantido | `tutorial/` | Passos numerados, sem desvios |
| Mostrar como cumprir uma tarefa | `guias/` | Receita objetiva: pré-requisito, passos, o que fazer se falhar |
| Listar fatos para consulta | `referencia/` | Tabelas e listas secas, completas; aponte o arquivo-fonte |
| Explicar como e por que | `explicacao/` | Texto corrido, contexto, alternativas |
| Registrar uma escolha difícil de desfazer | `decisoes/` | Modelo ADR (contexto, decisão, consequências) |

Regras: o código é a fonte da verdade (não copie listas que ele já tem); cada fato em um lugar só (os outros linkam); doc desatualizada que ninguém vai arrumar se **apaga**. Índice e regras completas: [docs/README.md](../README.md).

## Gerado × editável

| Arquivo | Editar à mão? |
|---|---|
| `packages/db/migrations/*.sql` aplicadas | ❌ (crie outra) |
| `data/force.sqlite` | ❌ (use `db:studio`) |
| `pnpm-lock.yaml`, `dist/`, `.turbo/` | ❌ |
