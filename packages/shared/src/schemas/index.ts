/**
 * @module @force/shared/schemas
 *
 * Barrel da camada de schemas Zod.
 *
 * Exporta:
 * - **Helpers** (`_helpers.ts`) — `textoOpcional`, `inteiroOpcional`,
 *   `classeOpcional`, `booleanoOpcional`. Usados pelos schemas de entidade.
 * - **Schemas de entidade** — para cada uma das 4 entidades (`ativo`,
 *   `evento`, `pneu`, `sub-ativo`) há 3 variantes: `*ImportSchema` (planilha),
 *   `*CreateSchema` (POST) e `*UpdateSchema` (PATCH parcial).
 *
 * Não há schemas de saída (response) — o backend devolve o formato cru
 * das colunas do Drizzle.
 */

export * from './_helpers.js';
export * from './ativo.js';
export * from './evento.js';
export * from './pneu.js';
export * from './sub-ativo.js';