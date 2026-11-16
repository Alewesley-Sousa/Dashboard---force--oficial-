import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export type Contrato = { id: number; sigla: string; nome: string; ativos: number };

const CHAVE = ['contratos'] as const;

export function useContratosConfig() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => apiFetch<Contrato[]>('/contratos'),
    staleTime: 30_000,
  });
}

function useInvalidar() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: CHAVE });
    void qc.invalidateQueries({ queryKey: ['constantes'] });
    void qc.invalidateQueries({ queryKey: ['backup-contagens'] });
  };
}

export function useCriarContrato() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (c: { sigla: string; nome: string }) =>
      apiFetch<Contrato>('/contratos', { method: 'POST', body: c }),
    onSuccess: invalidar,
  });
}

export function useEditarContrato() {
  const qc = useQueryClient();
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: ({ id, ...c }: { id: number; sigla: string; nome: string }) =>
      apiFetch<Contrato>(`/contratos/${id}`, { method: 'PATCH', body: c }),
    onSuccess: () => {
      invalidar();
      // A sigla muda nos ativos também.
      void qc.invalidateQueries({ queryKey: ['ativos'] });
    },
  });
}

export function useExcluirContrato() {
  const invalidar = useInvalidar();
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/contratos/${id}`, { method: 'DELETE' }),
    onSuccess: invalidar,
  });
}
