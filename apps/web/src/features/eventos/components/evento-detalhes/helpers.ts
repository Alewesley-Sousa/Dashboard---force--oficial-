

export function formatarData(data: string | null): string {
  if (!data) return '—';
  const d = new Date(data + (data.length === 10 ? 'T12:00:00' : ''));
  if (isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function diasDesde(data: string | null): number | null {
  if (!data) return null;
  const d = new Date(data + (data.length === 10 ? 'T12:00:00' : ''));
  if (isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function paletaTipo(tipo: string): { cor: string; bg: string; texto: string } {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return { cor: '#B85450', bg: '#B8545015', texto: '#8B3A37' };
  if (t.includes('vistoria')) return { cor: '#4A9E72', bg: '#4A9E7215', texto: '#376F51' };
  if (t.includes('manuten')) return { cor: '#B89040', bg: '#B8904015', texto: '#8F6D2E' };
  if (t.includes('moviment')) return { cor: '#044BD9', bg: '#044BD915', texto: '#044BD9' };
  return { cor: '#8A94A6', bg: '#8A94A615', texto: '#5A6270' };
}
