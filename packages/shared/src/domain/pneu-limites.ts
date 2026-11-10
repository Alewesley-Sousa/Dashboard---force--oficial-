/**
 * @module @force/shared/domain/pneu-limites
 *
 * Limites de sulco e de idade (DOT) dos pneus. Os valores abaixo são os
 * **padrões**; o dono pode ajustá-los em Configurações → Regras (ver
 * `configuracoes.ts`). Quem classifica deve receber os limites em vigor.
 */

/** Sulco abaixo disto (mm) é crítico: trocar já. */
export const SULCO_CRITICO_MM = 3;
/** Sulco abaixo disto (mm), e a partir do crítico, pede atenção. */
export const SULCO_ATENCAO_MM = 5;
/** Pneu com este tempo de fabricação (anos) ou mais está com o DOT vencido. */
export const DOT_VENCIDO_ANOS = 5;
/** A partir deste tempo (anos) o DOT entra em atenção. */
export const DOT_ATENCAO_ANOS = 4;

export type SaudeSulco = 'critico' | 'atencao' | 'bom';

export type LimitesSulco = { critico: number; atencao: number };

/** Classifica o sulco (mm): abaixo do crítico, abaixo da atenção, senão bom. */
export function classificarSulco(
  sulcoMm: number,
  limites: LimitesSulco = { critico: SULCO_CRITICO_MM, atencao: SULCO_ATENCAO_MM },
): SaudeSulco {
  if (sulcoMm < limites.critico) return 'critico';
  if (sulcoMm < limites.atencao) return 'atencao';
  return 'bom';
}

/**
 * Converte o DOT "WWYY" (ex.: "2318" = semana 23 de 2018) na data aproximada
 * de fabricação. Devolve `null` se o formato não for reconhecido.
 */
export function dataFabricacaoDot(dot: string | null | undefined): Date | null {
  if (!dot) return null;
  const limpo = String(dot).replace(/\D/g, '');
  if (limpo.length !== 4) return null;
  const semana = Number(limpo.slice(0, 2));
  const ano2 = Number(limpo.slice(2, 4));
  if (semana < 1 || semana > 53) return null;
  const base = new Date(2000 + ano2, 0, 1);
  base.setDate(base.getDate() + (semana - 1) * 7);
  return base;
}

/** Idade do pneu em anos a partir do DOT, ou `null` se o DOT for inválido. */
export function idadeDotEmAnos(
  dot: string | null | undefined,
  agora: Date = new Date(),
): number | null {
  const fabricacao = dataFabricacaoDot(dot);
  if (!fabricacao) return null;
  return (agora.getTime() - fabricacao.getTime()) / (365.25 * 86_400_000);
}

/** Itens na lixeira há mais que isto (dias) são destacados como antigos. */
export const LIXEIRA_ANTIGA_DIAS = 30;
