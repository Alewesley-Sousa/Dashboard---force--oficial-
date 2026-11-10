/**
 * @module @force/shared/domain
 *
 * Barrel da camada de domínio.
 *
 * Re-exporta toda a lógica pura do pacote:
 * - `ativos.ts` — tipo de posse (próprio/terceirizado) e derivação por código
 * - `classes.ts` — classes A/B/C/D/ND, cores e labels
 * - `codigos.ts` — geração de códigos sequenciais (VP0001, SAP0001, P0001)
 * - `datas.ts` — diff em dias e classificação de idade
 * - `disponibilidade.ts` — cálculo de percentual de disponibilidade
 * - `pneu.ts` — parsing e junção de eixo/lado
 * - `pneu-limites.ts` — limites de sulco e DOT (fonte única) e idade do pneu
 */

export * from './ativos.js';
export * from './classes.js';
export * from './codigos.js';
export * from './datas.js';
export * from './disponibilidade.js';
export * from './pneu.js';
export * from './pneu-limites.js';