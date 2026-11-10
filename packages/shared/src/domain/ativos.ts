/**
 * @module @force/shared/domain/ativos
 *
 * Utilitários de tipo de posse do ativo.
 *
 * O código define o tipo: `VPxxxx` = próprio, `VTxxxx` = terceirizado.
 * `derivarTipoPosse` é usado no import pra preencher o campo quando a
 * planilha não traz a coluna explicitamente.
 */


export type TipoPosse = 'proprio' | 'terceirizado';

export function derivarTipoPosse(codigo: string): TipoPosse | null {
  if (codigo.startsWith('VP')) return 'proprio';
  if (codigo.startsWith('VT')) return 'terceirizado';
  return null;
}