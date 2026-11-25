import { useQuery } from '@tanstack/react-query';
import { getTopAtivos } from '@/features/dashboard/api';
import { useFilterStore } from '@/stores/filter-store';

export function useTopAtivos() {
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const focoId = useFilterStore((s) => s.focoId);

  const filtros = { contrato, classe, focoId };

  return useQuery({
    queryKey: ['top-ativos', filtros],
    queryFn: () => getTopAtivos(filtros),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}