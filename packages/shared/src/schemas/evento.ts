import { z } from 'zod';
import { textoOpcional } from './comum.js';

export const EventoImportSchema = z.object({
  codigo: z.string().trim().optional(),
  data_evento: z.string().trim().min(1, 'data_evento é obrigatório'),
  ativo: z.string().trim().optional(),
  sub_ativo: z.string().trim().optional(),
  tipo: z.string().trim().min(1, 'tipo é obrigatório'),
  descricao: z.string().trim().min(1, 'descricao é obrigatória'),
  diagnostico: textoOpcional,
  classe_momento: z
    .union([z.enum(['A','B','C','D']), z.string(), z.null(), z.undefined()])
    .transform((v) => {
      const t = (v ?? '').toString().trim().toUpperCase();
      return t === 'A' || t === 'B' || t === 'C' || t === 'D' ? (t as 'A'|'B'|'C'|'D') : null;
    }),
  recomendacao: textoOpcional,
  prazo: textoOpcional,
  responsavel: textoOpcional,
  status: textoOpcional,
  validado_por: textoOpcional,
  evidencia_link: textoOpcional,
  observacoes: textoOpcional,
}).refine((v) => v.ativo || v.sub_ativo, {
  message: 'ao menos um de ativo ou sub_ativo deve ser informado',
});

export type EventoImport = z.infer<typeof EventoImportSchema>;