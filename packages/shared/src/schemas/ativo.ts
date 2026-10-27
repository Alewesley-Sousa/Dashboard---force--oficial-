import { z } from 'zod';
import { textoOpcional, inteiroOpcional, classeOpcional } from './comum.js';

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
});

export type AtivoImport = z.infer<typeof AtivoImportSchema>;