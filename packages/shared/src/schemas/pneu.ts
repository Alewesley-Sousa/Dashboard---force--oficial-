import { z } from 'zod';
import { textoOpcional, inteiroOpcional } from './comum.js';

/* ---------- IMPORT ---------- */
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
export const PneuUpdateSchema = PneuCreateSchema.partial();

export type PneuUpdate = z.infer<typeof PneuUpdateSchema>;