import { z } from 'zod';
import { textoOpcional, inteiroOpcional } from './comum.js';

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