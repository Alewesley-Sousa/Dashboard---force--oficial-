import { z } from 'zod';
import { textoOpcional, inteiroOpcional, classeOpcional, booleanoOpcional } from './comum.js';

/* ---------- IMPORT (CSV/Excel) ---------- */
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
export const AtivoUpdateSchema = AtivoCreateSchema
  .omit({ tipo_posse: true })
  .partial();

export type AtivoUpdate = z.infer<typeof AtivoUpdateSchema>;