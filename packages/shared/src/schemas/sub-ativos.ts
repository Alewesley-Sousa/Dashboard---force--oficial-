import { z } from 'zod';
import { textoOpcional, classeOpcional, booleanoOpcional } from './comum.js';

/* ---------- IMPORT ---------- */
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
export const SubAtivoUpdateSchema = SubAtivoCreateSchema
  .omit({ ativo_pai: true })
  .partial();

export type SubAtivoUpdate = z.infer<typeof SubAtivoUpdateSchema>;