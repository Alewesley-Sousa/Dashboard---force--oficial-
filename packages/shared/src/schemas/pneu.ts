/**
 * @module @force/shared/schemas/pneu
 *
 * Schemas do pneu — import, create e update.
 *
 * Um pneu pode estar montado num ativo (com eixo + lado) ou solto em
 * estoque (`ativo_pai` null). O `codigo` (`Pxxxx`) é gerado pelo backend.
 *
 * A coluna `posicao` é **derivada** de `eixo` + `lado` via
 * `juntarPosicao` (em `domain/pneu.ts`). No import, a planilha traz uma
 * string única (`"EIXO 1 - esquerdo"`), que é quebrada por
 * `parsearPosicao`. No create da UI, `eixo` e `lado` vêm separados.
 *
 * Três variantes:
 * - `PneuImportSchema` — linha de CSV/Excel. `codigo` obrigatório. `posicao`
 *   é string única (será quebrada).
 * - `PneuCreateSchema` — POST da UI. `codigo` **não** vem. `eixo` obrigatório.
 *   `lado` opcional (estepe não tem lado).
 * - `PneuUpdateSchema` — PATCH parcial. Tudo opcional.
 */

import { z } from 'zod';
import { textoOpcional, inteiroOpcional } from './_helpers.js';

/* ---------- IMPORT ---------- */
/** Linha de planilha de pneu, pronta pra upsert. */
export const PneuImportSchema = z.object({
  codigo: z.string().trim().min(1, 'codigo é obrigatório'),
  ativo_pai: textoOpcional,
  posicao: textoOpcional,
  marca: textoOpcional,
  medida: textoOpcional,
  dot: textoOpcional,
  sulco_atual: textoOpcional,
  data_instalacao: textoOpcional,
  km_instalacao: inteiroOpcional,
  observacoes: textoOpcional,
});

export type PneuImport = z.infer<typeof PneuImportSchema>;

/* ---------- CREATE ----------
 * `codigo` gerado pelo backend.
 * `posicao` é derivado de eixo + lado.
 */
/** Payload do `POST /pneus`. */
export const PneuCreateSchema = z.object({
  ativo_pai: z.string().trim().optional(),
  eixo: z.string().trim().min(1, 'eixo é obrigatório'),
  lado: z.string().trim().optional(),
  marca: z.string().trim().optional(),
  medida: z.string().trim().optional(),
  dot: z.string().trim().optional(),
  sulco_atual: z.string().trim().optional(),
  data_instalacao: z.string().trim().optional(),
  km_instalacao: z.coerce.number().int().min(0).optional().nullable(),
  observacoes: z.string().trim().optional(),
});

export type PneuCreate = z.infer<typeof PneuCreateSchema>;

/* ---------- UPDATE ---------- */
/** Payload do `PATCH /pneus/:codigo`. Tudo opcional. */
export const PneuUpdateSchema = PneuCreateSchema.partial();

export type PneuUpdate = z.infer<typeof PneuUpdateSchema>;