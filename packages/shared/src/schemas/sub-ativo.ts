/**
 * @module @force/shared/schemas/sub-ativo
 *
 * Schemas do sub-ativo (SAP) — entrada, import e update.
 *
 * Um sub-ativo é sempre filho de um ativo pai (rádio, cadeira, equipamento
 * acoplado). O `codigo` (`SAPxxxx`) é gerado pelo backend, nunca enviado
 * pelo cliente.
 *
 * Três variantes:
 * - `SubAtivoImportSchema` — linha de CSV/Excel. `codigo` pode vir
 *   preenchido; `ativo_pai` é obrigatório. Campos vazios são normalizados
 *   pelos helpers (texto → `'-'`, classe → `'ND'`).
 * - `SubAtivoCreateSchema` — POST da UI. `codigo` não vem; `ativo_pai` é
 *   obrigatório; `tipo` é obrigatório; `classe` default `'ND'`;
 *   `disponivel` default `true`.
 * - `SubAtivoUpdateSchema` — PATCH parcial. `ativo_pai` imutável (não pode
 *   trocar de pai via PATCH); todos os demais opcionais.
 */

import { z } from 'zod';
import { textoOpcional, classeOpcional, booleanoOpcional } from './_helpers.js';

/* ---------- IMPORT ---------- */
/** Linha de planilha de sub-ativo, pronta pra upsert. */
export const SubAtivoImportSchema = z.object({
  codigo: z.string().trim().min(1, 'codigo é obrigatório'),
  ativo_pai: z.string().trim().min(1, 'ativo_pai é obrigatório'),
  tipo: textoOpcional,
  numero_serie: textoOpcional,
  marca: textoOpcional,
  modelo: textoOpcional,
  status: textoOpcional,
  observacoes: textoOpcional,
  classe: classeOpcional.optional(),
  disponivel: booleanoOpcional(true).optional(),
});

export type SubAtivoImport = z.infer<typeof SubAtivoImportSchema>;

/* ---------- CREATE ----------
 * `codigo` é gerado pelo backend (SAPxxxx).
 */
/** Payload do `POST /sub-ativos`. */
export const SubAtivoCreateSchema = z.object({
  ativo_pai: z.string().trim().min(1, 'ativo_pai é obrigatório'),
  tipo: z.string().trim().min(1, 'tipo é obrigatório'),
  numero_serie: z.string().trim().optional(),
  marca: z.string().trim().optional(),
  modelo: z.string().trim().optional(),
  status: z.string().trim().optional(),
  observacoes: z.string().trim().optional(),
  classe: z.enum(['A', 'B', 'C', 'D', 'ND']).default('ND'),
  disponivel: z.boolean().default(true),
});

export type SubAtivoCreate = z.infer<typeof SubAtivoCreateSchema>;

/* ---------- UPDATE ---------- */
/** Payload do `PATCH /sub-ativos/:codigo`. Tudo opcional; `ativo_pai` imutável. */
export const SubAtivoUpdateSchema = SubAtivoCreateSchema
  .omit({ ativo_pai: true })
  .partial();

export type SubAtivoUpdate = z.infer<typeof SubAtivoUpdateSchema>;