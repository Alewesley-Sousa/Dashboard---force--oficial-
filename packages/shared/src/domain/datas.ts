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