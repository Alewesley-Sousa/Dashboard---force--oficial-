/**
 * @module @force/shared/schemas/ativo
 *
 * Schemas do ativo (VP/VT) — import, create e update.
 *
 * Um ativo é o veículo principal (caminhão, carreta, etc). O `codigo` segue
 * o padrão `VPxxxx` (próprio) ou `VTxxxx` (terceirizado), gerado pelo backend
 * a partir de `tipo_posse`.
 *
 * Três variantes:
 * - `AtivoImportSchema` — linha de CSV/Excel. `codigo` obrigatório (vem da
 *   planilha). Campos vazios normalizados pelos helpers.
 * - `AtivoCreateSchema` — POST da UI. `codigo` **não** vem — backend gera.
 *   `tipo_posse` obrigatório (define VP/VT). `contrato` e `tipo` obrigatórios.
 * - `AtivoUpdateSchema` — PATCH parcial. Omite `tipo_posse` (não muda código
 *   depois de criado). Todos os campos opcionais.
 */

import { z } from 'zod';
import { textoOpcional, inteiroOpcional, classeOpcional, booleanoOpcional } from './_helpers.js';

/* ---------- IMPORT (CSV/Excel) ---------- */
/** Linha de planilha de ativo, pronta pra upsert. */
export const AtivoImportSchema = z.object({
  codigo: z.string().trim().min(1, 'codigo é obrigatório'),
  placa: textoOpcional,
  contrato: textoOpcional,
  chassi: textoOpcional,
  tipo: textoOpcional,
  marca: textoOpcional,
  modelo: textoOpcional,
  ano: inteiroOpcional,
  titular: textoOpcional,
  status: textoOpcional,
  pendencias_abertas: textoOpcional,
  link_checklist: textoOpcional,
  classe: classeOpcional.optional(),
  disponivel: booleanoOpcional(true).optional(),
});

export type AtivoImport = z.infer<typeof AtivoImportSchema>;

/* ---------- CREATE (POST) ----------
 * `codigo` NÃO vem no body — o backend gera automaticamente
 * a partir de `tipo_posse` (proprio → VPxxxx, terceirizado → VTxxxx).
 */
/** Payload do `POST /ativos`. */
export const AtivoCreateSchema = z.object({
  tipo_posse: z.enum(['proprio', 'terceirizado']),
  placa: z.string().trim().optional(),
  contrato: z.string().trim().min(1, 'contrato é obrigatório'),
  tipo: z.string().trim().min(1, 'tipo é obrigatório'),
  chassi: z.string().trim().optional(),
  marca: z.string().trim().optional(),
  modelo: z.string().trim().optional(),
  ano: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
  titular: z.string().trim().optional(),
  status: z.string().trim().optional(),
  classe: z.enum(['A', 'B', 'C', 'D', 'ND']).default('ND'),
  pendencias_abertas: z.string().trim().optional(),
  link_checklist: z.string().trim().optional(),
  disponivel: z.boolean().default(true),
});

export type AtivoCreate = z.infer<typeof AtivoCreateSchema>;

/* ---------- UPDATE (PATCH) ---------- */
/** Payload do `PATCH /ativos/:codigo`. Tudo opcional; `tipo_posse` imutável. */
export const AtivoUpdateSchema = AtivoCreateSchema
  .omit({ tipo_posse: true })
  .partial();

export type AtivoUpdate = z.infer<typeof AtivoUpdateSchema>;