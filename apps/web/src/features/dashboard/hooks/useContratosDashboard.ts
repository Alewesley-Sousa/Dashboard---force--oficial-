import { useQuery } from '@tanstack/react-query';
import { getContratos, getHeatmap } from '@/features/dashboard/api';
import { useFilterStore } from '@/stores/filter-store';

export function useContratosDashboard() {
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const focoId = useFilterStore((s) => s.focoId);

  const filtros = { contrato, classe, focoId };
  const usarHeatmap = contrato === 'todos';

  return useQuery({
    queryKey: ['contratos', filtros, usarHeatmap ? 'heatmap' : 'donut'],
    queryFn: () => (usarHeatmap ? getHeatmap(filtros) : getContratos(filtros)),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}