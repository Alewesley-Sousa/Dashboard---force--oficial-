/**
 * @module @force/shared/domain/disponibilidade
 *
 * Cálculo de disponibilidade de frota.
 *
 * Regra de negócio central do dashboard:
 * - `percentual` = disponíveis / (disponíveis + indisponíveis)
 * - `ND` fica de fora do denominador (não penaliza frota sem classificação)
 * - `semIndisponiveis` permite o front mostrar estado-neutro (ex: "tudo ok")
 */


export type Disponibilidade = {
  disponivel: number;      // quantidade de ativos/sub-ativos com disponivel = true
  indisponivel: number;    // quantidade com disponivel = false
  nd: number;              // classe ND (informativo, não entra no total)
  total: number;           // disponivel + indisponivel
  percentual: number;      // 0–100, arredondado
  semIndisponiveis: boolean; // true quando indisponivel === 0 (para estado-neutro)
};

/**
 * Calcula disponibilidade a partir da contagem de disponíveis/indisponíveis.
 *
 * Regra:
 * - disponivel   = ativos com `disponivel = true`
 * - indisponivel = ativos com `disponivel = false`
 * - ND           = informativo, fora do total (não conta no percentual)
 * - percentual   = disponivel / (disponivel + indisponivel)
 * - semIndisponiveis = true quando não há indisponíveis (para estado-neutro no front)
 */
export function calcularDisponibilidade(
  disponivel: number,
  indisponivel: number,
  nd: number,
): Disponibilidade {
  const total = disponivel + indisponivel;
  const percentual = total ? Math.round((disponivel / total) * 100) : 0;

  return {
    disponivel,
    indisponivel,
    nd,
    total,
    percentual,
    semIndisponiveis: indisponivel === 0,
  };
}