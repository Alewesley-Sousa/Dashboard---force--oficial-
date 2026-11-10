import { FileText, ClipboardList, AlertTriangle, MapPin, Activity } from 'lucide-react';

/* ============================================================
   HELPERS
   ============================================================ */

export function formatarData(data: string | null): string {
  if (!data) return '—';
  const d = new Date(data);
  if (isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function diasDesde(data: string | null): number | null {
  if (!data) return null;
  const d = new Date(data);
  if (isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

export function IconeEvento({ tipo }: { tipo: string }) {
  const t = tipo.toLowerCase();
  if (t.includes('avaria')) return AlertTriangle;
  if (t.includes('vistoria')) return ClipboardList;
  if (t.includes('manuten')) return Activity;
  if (t.includes('moviment')) return MapPin;
  return FileText;
}
