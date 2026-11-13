import { ArrowLeft } from 'lucide-react';
import { useFilterStore } from '@/stores/filter-store';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

type AtivoDetalhe = {
  codigo: string;
  placa: string | null;
  contrato: string | null;
};

export function Breadcrumb() {
  const focoId = useFilterStore((s) => s.focoId);
  const sairDoFoco = useFilterStore((s) => s.sairDoFoco);

  const { data } = useQuery({
    queryKey: ['foco-ativo', focoId],
    queryFn: async () => {
      if (!focoId) return null;
      try {
        return await apiFetch<AtivoDetalhe>(`/ativos/${focoId}`);
      } catch {
        return null;
      }
    },
    enabled: !!focoId,
    staleTime: 60_000,
  });

  if (!focoId) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 rounded border border-accent/25 bg-[linear-gradient(90deg,rgba(4,75,217,0.1),rgba(4,178,217,0.04)_60%,transparent_100%)] px-4 py-2.5 text-xs">
      <button
        type="button"
        onClick={sairDoFoco}
        className="flex items-center gap-1.5 rounded-sm border border-border bg-card px-2.5 py-1 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent hover:text-white"
      >
        <ArrowLeft size={12} />
        Voltar ao portfólio
      </button>
      <span className="text-[0.71875rem] text-text-sec">
        Portfólio <span className="opacity-50">›</span>{' '}
        <strong className="text-text">{data?.contrato ?? '—'}</strong>{' '}
        <span className="opacity-50">›</span>{' '}
        <strong className="text-text">{data?.codigo ?? focoId}</strong>
      </span>
      <span className="ml-auto rounded-full bg-accent px-2.5 py-0.5 text-[0.59375rem] font-bold uppercase tracking-[0.05em] text-white">
        Foco contextual
      </span>
    </div>
  );
}