import { z } from 'zod';
import { textoOpcional, classeOpcional } from './comum.js';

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
});

export type SubAtivoImport = z.infer<typeof SubAtivoImportSchema>;