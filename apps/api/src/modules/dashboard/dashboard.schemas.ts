import { z } from 'zod';

/** Filtros aceitos por todos os endpoints de dashboard. */
export const FiltrosSchema = z.object({
  contrato: z.string().optional(),
  classe: z.enum(['A', 'B', 'C', 'D', 'ND']).optional(),
  foco: z.string().optional(),
});

export type Filtros = z.infer<typeof FiltrosSchema>;

/** Contagem por classe. */
export const ContagemClassesSchema = z.object({
  A: z.number(),
  B: z.number(),
  C: z.number(),
  D: z.number(),
  ND: z.number(),
});

/** KPI card. */
export const KpiCardSchema = z.object({
  valor: z.number(),
  contexto: z.string(),
  contextoAtivo: z.boolean(),
});

/** GET /dashboard/kpis */
export const KpisSchema = z.object({
  ativos: KpiCardSchema,
  subativos: KpiCardSchema,
  eventos: KpiCardSchema,
  bloqueados: KpiCardSchema,
});

/** GET /dashboard/classes */
export const ClassesResponseSchema = z.object({
  ativos: ContagemClassesSchema,
  subativos: ContagemClassesSchema,
});

/** GET /dashboard/contratos */
export const ContratoLinhaSchema = z.object({
  contrato: z.string(),
  classes: ContagemClassesSchema,
  total: z.number(),
});

export const ContratosResponseSchema = z.object({
  itens: z.array(ContratoLinhaSchema),
});

/** GET /dashboard/heatmap */
export const HeatmapResponseSchema = z.object({
  itens: z.array(ContratoLinhaSchema),
});

/** GET /dashboard/disponibilidade */
export const DisponibilidadeResponseSchema = z.object({
  disponivel: z.number(),
  indisponivel: z.number(),
  nd: z.number(),
  total: z.number(),
  percentual: z.number(),
  semIndisponiveis: z.boolean(),
  contexto: z.string(),
  contextoAtivo: z.boolean(),
  base: z.object({
    classificados: z.number(),
    semClassificacao: z.number(),
  }),
  composicao: z.object({
    A: z.number(),
    B: z.number(),
    C: z.number(),
  }),
});

/** GET /dashboard/top-ativos e top-subativos */
export const ItemTopSchema = z.object({
  id: z.number(),
  codigo: z.string(),
  placa: z.string().nullable(),
  ativoPai: z.string().nullable(),
  classe: z.enum(['A', 'B', 'C', 'D', 'ND']),
  classeCalculada: z.enum(['A', 'B', 'C', 'D', 'ND']).nullable(),
  disponivel: z.boolean(),
  contrato: z.string().nullable(),
  diasEmAberto: z.number(),
  recomendacao: z.string().nullable(),
  dataEventoMaisAntigo: z.string().nullable(),
});

export const TopResponseSchema = z.object({
  itens: z.array(ItemTopSchema),
});