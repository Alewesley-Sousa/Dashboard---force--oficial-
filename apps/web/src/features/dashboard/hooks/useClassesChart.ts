import { useQuery } from '@tanstack/react-query';
import { getClasses } from '@/features/dashboard/api';
import { useFilterStore } from '@/stores/filter-store';

export function useClassesChart() {
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const focoId = useFilterStore((s) => s.focoId);

  const filtros = { contrato, classe, focoId };

  return useQuery({
    queryKey: ['classes', filtros],
    queryFn: () => getClasses(filtros),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}