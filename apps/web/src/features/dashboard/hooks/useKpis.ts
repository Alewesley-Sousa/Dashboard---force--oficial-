import { useQuery } from '@tanstack/react-query';
import { getKpis } from '@/features/dashboard/api';
import { useFilterStore } from '@/stores/filter-store';

export function useKpis() {
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const focoId = useFilterStore((s) => s.focoId);

  const filtros = { contrato, classe, focoId };

  return useQuery({
    queryKey: ['kpis', filtros],
    queryFn: () => getKpis(filtros),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}