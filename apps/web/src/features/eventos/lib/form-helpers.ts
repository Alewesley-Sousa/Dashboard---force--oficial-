import { AlertCircle, ClipboardList, FileText, MapPin, Wrench } from 'lucide-react';
import type { EventoResponse } from '../hooks/useEventosMutations';

/* ============================================================
   HELPERS
   ============================================================ */

export function prepararIniciais(
  e: EventoResponse | null | undefined,
): Record<string, unknown> | undefined {
  if (!e) return undefined;
  return {
    codigo: e.codigo ?? '',
    data_evento: e.data_evento,
    ativo: e.ativo_codigo ?? '',
    sub_ativo: e.sub_ativo_codigo ?? '',
    tipo: e.tipo,
    descricao: e.descricao,
    diagnostico: e.diagnostico ?? '',
    classe_momento: e.classe_momento ?? undefined,
    recomendacao: e.recomendacao ?? '',
    prazo: e.prazo ?? '',
    responsavel: e.responsavel ?? '',
    status: e.status ?? '',
    validado_por: e.validado_por ?? '',
    evidencia_link: e.evidencia_link ?? '',
    observacoes: e.observacoes ?? '',
  };
}

export function dataHoje(): string {
  return new Date().toISOString().slice(0, 10);
}

export function IconeTipoEvento({ tipo }: { tipo: string }) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return AlertCircle;
  if (t.includes('vistoria')) return ClipboardList;
  if (t.includes('manuten')) return Wrench;
  if (t.includes('moviment')) return MapPin;
  return FileText;
}
