import { useFilterStore } from '@/stores/filter-store';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { useKpis } from '../hooks/useKpis';

type AtivoDetalhe = {
  codigo: string;
  placa: string | null;
  contrato: string | null;
  pendencias_abertas: string | null;
  subAtivos?: Array<{ codigo: string }>;
};

export function FocusHero() {
  const focoId = useFilterStore((s) => s.focoId);
  const { data: kpis } = useKpis();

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
    <div className="@container mb-4 rounded-lg border border-accent/25 bg-[linear-gradient(135deg,rgba(4,75,217,0.08),rgba(4,178,217,0.03))] p-4">
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <h2 className="text-lg font-bold tracking-tight text-text">
          {data?.codigo ?? focoId} — {data?.placa ?? '—'}
        </h2>
        <span className="text-[0.71875rem] text-text-sec">
          {data?.contrato ?? '—'} · {data?.pendencias_abertas ?? 'Sem pendências'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 @lg:grid-cols-3">
        <div className="rounded border border-border-sub bg-card p-2.5">
          <div className="text-xl font-bold text-text">
            {kpis?.subativos.valor ?? 0}
          </div>
          <div className="text-[0.65625rem] uppercase tracking-[0.05em] text-text-ter">
            Sub-ativos
          </div>
        </div>
        <div className="rounded border border-border-sub bg-card p-2.5">
          <div className="text-xl font-bold text-text">
            {kpis?.eventos.valor ?? 0}
          </div>
          <div className="text-[0.65625rem] uppercase tracking-[0.05em] text-text-ter">
            Eventos abertos
          </div>
        </div>
        <div className="rounded border border-border-sub bg-card p-2.5">
          <div className="text-xl font-bold text-d">
            {kpis?.bloqueados.valor ?? 0}
          </div>
          <div className="text-[0.65625rem] uppercase tracking-[0.05em] text-text-ter">
            Indisponíveis
          </div>
        </div>
      </div>
    </div>
  );
}