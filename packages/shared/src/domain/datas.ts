/**
 * @module @force/shared/domain/datas
 *
 * Utilitários de cálculo de idade em dias e classificação.
 *
 * Usado pra colorir eventos/checklists antigos e destacar pendências.
 * `classificarDias` retorna `''` (neutro), `'medio'` (60-180 dias) ou
 * `'grave'` (>=180 dias).
 */




export function diasDesde(dataISO: string, hoje = new Date()): number {
  const data = new Date(dataISO);
  return Math.floor((hoje.getTime() - data.getTime()) / (1000 * 60 * 60 * 24));
}

export type ClasseDias = '' | 'medio' | 'grave';

export function classificarDias(dias: number): ClasseDias {
  if (dias >= 180) return 'grave';
  if (dias >= 60) return 'medio';
  return '';
}