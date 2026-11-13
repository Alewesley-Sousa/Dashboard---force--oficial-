import { useKpis } from '../hooks/useKpis';
import { KpiCard } from './KpiCard';

export function KpiGrid() {
  const { data, isLoading, isError } = useKpis();

  if (isError) {
    return (
      <div className="rounded-lg border border-d border-d/40 bg-card p-4 text-center text-sm text-d">
        Não foi possível carregar os KPIs. Verifique se a API está rodando em{' '}
        <code className="rounded bg-hover px-1 py-0.5 text-xs">localhost:3001</code>.
      </div>
    );
  }

  return (
    <div className="@container">
    <div className="grid grid-cols-1 gap-4 @md:grid-cols-2 @3xl:grid-cols-4">
      <KpiCard titulo="Ativos" dado={data?.ativos} carregando={isLoading} />
      <KpiCard titulo="Sub-ativos" dado={data?.subativos} carregando={isLoading} />
      <KpiCard titulo="Eventos abertos" dado={data?.eventos} carregando={isLoading} />
      <KpiCard
        titulo="Indisponíveis"
        dado={data?.bloqueados}
        carregando={isLoading}
        variante="alerta"
      />
    </div>
    </div>
  );
}