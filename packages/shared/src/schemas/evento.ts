/**
 * @module @force/shared/schemas/evento
 *
 * Schemas do evento — import, create e update.
 *
 * Um evento é qualquer ocorrência registrada num ativo ou sub-ativo
 * (avaria, vistoria, movimentação, manutenção). O evento aponta pra
 * **um** dos dois (ativo **ou** sub-ativo), nunca os dois ao mesmo tempo
 * — a regra é garantida por `.refine(...)`.
 *
 * Três variantes:
 * - `EventoImportSchema` — linha de CSV/Excel. `codigo` opcional. `data_evento`,
 *   `tipo` e `descricao` obrigatórios.
 * - `EventoCreateSchema` — POST da UI. `codigo` opcional (backend gera se vazio).
 *   `refine` exige ao menos `ativo` ou `sub_ativo`.
 * - `EventoUpdateSchema` — PATCH parcial. Sem `.refine` — o estado final
 *   (após merge) que precisa ter ao menos um vínculo, não o payload.
 */

import { z } from 'zod';
import { textoOpcional } from './_helpers.js';

/* ---------- IMPORT ---------- */
/** Linha de planilha de evento, pronta pra upsert. */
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

/* ---------- CREATE ---------- */
/** Payload do `POST /eventos`. */
export const EventoCreateSchema = z
  .object({
    codigo: z.string().trim().optional(),
    data_evento: z.string().trim().min(1, 'data_evento é obrigatório'),
    ativo: z.string().trim().optional(),
    sub_ativo: z.string().trim().optional(),
    tipo: z.string().trim().min(1, 'tipo é obrigatório'),
    descricao: z.string().trim().min(1, 'descricao é obrigatória'),
    diagnostico: z.string().trim().optional(),
    classe_momento: z.enum(['A', 'B', 'C', 'D']).optional(),
    recomendacao: z.string().trim().optional(),
    prazo: z.string().trim().optional(),
    responsavel: z.string().trim().optional(),
    status: z.string().trim().optional(),
    validado_por: z.string().trim().optional(),
    evidencia_link: z.string().trim().optional(),
    observacoes: z.string().trim().optional(),
  })
  .refine((v) => v.ativo || v.sub_ativo, {
    message: 'ao menos um de ativo ou sub_ativo deve ser informado',
    path: ['ativo'],
  });

export type EventoCreate = z.infer<typeof EventoCreateSchema>;

/* ---------- UPDATE ---------- */
/** Payload do `PATCH /eventos/:codigo`. Tudo opcional. */
export const EventoUpdateSchema = z
  .object({
    data_evento: z.string().trim().min(1).optional(),
    ativo: z.string().trim().optional(),
    sub_ativo: z.string().trim().optional(),
    tipo: z.string().trim().optional(),
    descricao: z.string().trim().optional(),
    diagnostico: z.string().trim().optional(),
    classe_momento: z.enum(['A', 'B', 'C', 'D']).nullable().optional(),
    recomendacao: z.string().trim().optional(),
    prazo: z.string().trim().optional(),
    responsavel: z.string().trim().optional(),
    status: z.string().trim().optional(),
    validado_por: z.string().trim().optional(),
    evidencia_link: z.string().trim().optional(),
    observacoes: z.string().trim().optional(),
  })
  .partial();

export type EventoUpdate = z.infer<typeof EventoUpdateSchema>;