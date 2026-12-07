# Frontend

`apps/web`: React 19, Vite, Tailwind 4, TanStack Query, react-router-dom 7, zustand.

## Organização

```
src/
├── app/                 App (envolvida por RequerLogin), providers e rotas
├── components/layout/   AppShell, Sidebar, Topbar, MenuUsuario
├── features/<recurso>/  pages/ · components/ · hooks/ · lib/   (alertas, api-docs, ativos, auditoria, auth, configuracoes, dashboard, eventos, imports, lixeira, pneus, sincronizacao, sub-ativos, usuarios)
├── components/ui/       peças compartilhadas (SeletorLista, MenuAcoes, LinhaCompacta, CampoBusca, AnimatedModal…)
├── hooks/               só hooks usados por mais de uma feature (useNotifications, useBuscaInicial)
├── lib/api/             client e mutations genéricas
└── stores/              estado local (zustand)
```

Regras:
- Página monta, hook busca dados, função pura (em `shared` ou `lib/`) decide.
- **Tipos e `apiFetch` do recurso ficam no hook da própria feature** (`features/<recurso>/hooks`); não há arquivo central de endpoints. O dashboard concentra as chamadas em `features/dashboard/api.ts`.
- `lib/` de feature é **pasta** (`lib/index.ts` + arquivos por assunto); funções e constantes que não são componentes vão para lá.
- Arquivo passou de ~400 linhas? Divida em uma subpasta com o nome do componente em kebab-case (`partes.tsx` para subcomponentes, `lib.ts` para tipos e funções), como em `evento-detalhes/` e `sub-ativos-drawer/`.
- **Login:** `features/auth/components/RequerLogin` envolve o app inteiro: sem sessão mostra o login; com senha provisória, a troca obrigatória. Dentro dele, `useUsuario()`/`useEhAdmin()` dão o usuário; telas só de admin usam `SoAdmin` (a API barra de qualquer forma).
- `apiFetch` envia `credentials: 'include'` e, num `401` fora de `/auth`, derruba a sessão no cache (volta para o login). Qualquer `fetch` direto precisa do mesmo `credentials`.
- Nomes: componentes em PascalCase, hooks `useX.ts`, demais arquivos e subpastas em kebab-case.

## Peças compartilhadas (use antes de criar outra)

| Peça | Onde | Para quê |
|---|---|---|
| `Th` | `components/ui/Th.tsx` | Cabeçalho de coluna (`compacto`, `direita`, `quebra`) |
| `BotaoIcone` | `components/ui/BotaoIcone.tsx` | Botão só de ícone: `tom="ver" \| "editar" \| "perigo"` |
| `ClassePill`, `StatusPill` | `components/ui/pills.tsx` | Selos de classe e disponibilidade |
| `classeDias` | `lib/classes-config.ts` | Cor do selo de dias em aberto |
| `BadgeClasse`, `StatCard`, `LinhaInfo`, `Bloco`, `ItemEvento` | `components/detalhes/` | Blocos dos modais de detalhes |
| `SeletorLista`, `MenuAcoes`, `LinhaCompacta`, `CampoBusca` | `components/ui/` | Seletor, menu ⋮, lista compacta e busca com sugestões |
| `useBuscaInicial` | `hooks/useBuscaInicial.ts` | Estado de busca já preenchido com `?busca=` da URL (as listas aceitam links como `/ativos?busca=ABC1234`) |

Em arquivo de componente, exporte só componentes (regra `react-refresh`); funções e constantes vão para `lib/`.

## Responsividade — padrões e checklist

Mobile-first com Tailwind 4: o estilo base é o do celular; `sm:`, `md:`, `lg:` só acrescentam.

### Padrões do projeto

| Necessidade | Como fazer |
|---|---|
| Navegação | Abaixo de `lg` a sidebar é gaveta (`useMenuStore`, classe `body.menu-aberto`). Variante `expandida:` = fixada (desktop) ou gaveta aberta. |
| Altura de tela | `h-dvh` / `max-h-[90dvh]`, nunca `vh` (barra de endereço do celular). |
| Notch do iPhone | `viewport-fit=cover` + `env(safe-area-inset-*)` (AppShell e modais). |
| Layout que depende do espaço disponível | Container Queries: pai com `@container`, filho com `@md:`, `@3xl:`… Não use `container-type` em um ancestral de elementos `fixed` (ele os prende dentro do contêiner). |
| Tabela com muitas colunas | Lista compacta no mobile: `<ListaCompacta><LinhaCompacta topo base …/></ListaCompacta>` (`components/ui/LinhaCompacta.tsx`, visível só abaixo de `md`) e a tabela com `hidden md:block`. Veja `AtivosTable.tsx`. |
| Modal | `AnimatedModal` já encosta embaixo no celular. Em modais próprios: `items-end sm:items-center`, `rounded-t-xl sm:rounded-xl`. |
| Botões só de ícone | `h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10` (40px no toque). |
| Tamanho de texto | `text-[0.6875rem]` (rem), não px. |
| Larguras | `min-w-0`, `flex-1`, `w-full`, `max-w-[…rem]`; evite `w-[Npx]` fixo. O conteúdo das páginas é limitado a `112rem` no AppShell. |

### Checklist por largura

Testar no DevTools (modo dispositivo) e, ao final, em um iPhone/Android reais.

| Largura | Verificar |
|---|---|
| 320 px | Sem rolagem horizontal da página; busca do topo cabe; gaveta abre/fecha; botões do rodapé dos modais visíveis |
| 375–430 px | Tabelas como cartões; filtros empilham; alvos de toque ≥ 40 px; teclado virtual não cobre o campo ativo |
| 768 px | Gaveta ainda ativa; tabelas voltam ao formato de tabela; modais centralizados |
| 1024 px | Sidebar fina fixa aparece; painel em 2 colunas onde cabe |
| 1366–1440 px | Sem regressão visual em relação ao desktop original |
| 1920 px | Densidade confortável |
| 2560 px+ | Conteúdo centralizado e limitado (não estica) |

Transversais: rotação retrato ↔ paisagem; zoom 200 %; navegação só por teclado e por toque (nada depende de hover); tema claro e escuro; Chrome, Safari, Firefox e Edge.
