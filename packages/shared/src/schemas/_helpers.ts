/**
 * @module @force/shared/schemas/_helpers
 *
 * Schemas Zod auxiliares usados pelos schemas de entidade.
 *
 * Cada helper aceita entradas "sujas" (string do Excel, número como string,
 * null, undefined) e normaliza para um tipo canônico:
 *
 * | Helper              | Vazio →           |
 * |---------------------|-------------------|
 * | `textoOpcional`     | `'-'`             |
 * | `inteiroOpcional`   | `null`            |
 * | `classeOpcional`    | `'ND'`            |
 * | `booleanoOpcional`  | `defaultTrue`     |
 *
 * Os helpers não validam semântica — só normalizam. A validação semântica
 * (ex: `min(1)`, `enum(...)`) fica nos schemas de cada entidade.
 *
 * @example
 * ```ts
 * import { textoOpcional } from '@force/shared';
 *
 * const schema = z.object({
 *   observacoes: textoOpcional,  // '' → '-', null → '-', '  x  ' → 'x'
 * });
 * ```
 */

import { z } from 'zod';

/**
 * Texto opcional → `'-'` quando vazio.
 *
 * Aplica `trim`. `null` e `undefined` contam como vazio.
 * Nunca retorna `null` — sempre uma string, com `'-'` no vazio.
 */
export const textoOpcional = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => {
    const t = (v ?? '').toString().trim();
    return t === '' ? '-' : t;
  });

/**
 * Inteiro opcional → `null` quando vazio.
 *
 * Aceita `'2022'`, `'2022.0'` (vindo do Excel), `'-'`, `null`, `undefined`.
 * Trunca decimais com `Math.trunc` — `'2.7'` vira `2`.
 */
export const inteiroOpcional = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined) return null;
    const s = v.toString().trim().replace(/\.0$/, '');
    if (s === '' || s === '-') return null;
    const n = Number(s);
    return Number.isFinite(n) ? Math.trunc(n) : null;
  });

/**
 * Classe opcional → `'ND'` quando vazio ou inválido.
 *
 * Normaliza `'N/D'` para `'ND'`, faz `toUpperCase`, e qualquer valor fora
 * de A/B/C/D/ND vira `'ND'`. Nunca rejeita — sempre cai num valor válido.
 */
export const classeOpcional = z
  .union([z.enum(['A', 'B', 'C', 'D', 'ND']), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    const t = (v ?? '').toString().trim().toUpperCase();
    if (t === 'A' || t === 'B' || t === 'C' || t === 'D' || t === 'ND' || t === 'N/D') {
      return t === 'N/D' ? 'ND' : t;
    }
    return 'ND';
  });

/**
 * Booleano opcional com valor padrão configurável.
 *
 * Aceita `true`/`false` nativos, `'Sim'`, `'S'`, `'TRUE'`, `'1'`, `'verdadeiro'`,
 * `'Não'`, `'Nao'`, `'N'`, `'FALSE'`, `'0'`, `'falso'`, `null`, `undefined`.
 *
 * Vazio ou valor desconhecido → `defaultTrue` (padrão `true`).
 *
 * @param defaultTrue - Valor assumido quando o campo está vazio. Padrão: `true`.
 */
export const booleanoOpcional = (defaultTrue = true) =>
  z
    .union([z.boolean(), z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      const t = (v ?? '').toString().trim().toLowerCase();
      if (t === '') return defaultTrue;
      if (['sim', 's', 'true', '1', 'verdadeiro', 'yes', 'y'].includes(t)) return true;
      if (['não', 'nao', 'n', 'false', '0', 'falso', 'no'].includes(t)) return false;
      return defaultTrue;
    });