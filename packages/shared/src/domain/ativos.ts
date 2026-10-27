export type TipoPosse = 'proprio' | 'terceirizado';

export function derivarTipoPosse(codigo: string): TipoPosse | null {
  if (codigo.startsWith('VP')) return 'proprio';
  if (codigo.startsWith('VT')) return 'terceirizado';
  return null;
}