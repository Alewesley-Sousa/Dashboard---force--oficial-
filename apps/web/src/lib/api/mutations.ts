import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './client';

/* ---------- Criar ---------- */
export function useCriar<T>(recurso: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: unknown) =>
      apiFetch<T>(`/${recurso}`, { method: 'POST', body: dados }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

/* ---------- Editar ---------- */
export function useEditar<T>(recurso: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ codigo, dados }: { codigo: string; dados: unknown }) =>
      apiFetch<T>(`/${recurso}/${codigo}`, { method: 'PATCH', body: dados }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

/* ---------- Excluir (soft) ---------- */
export function useExcluir(recurso: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) =>
      apiFetch<{ ativo?: unknown; subAtivosExcluidos?: number }>(
        `/${recurso}/${codigo}`,
        { method: 'DELETE' },
      ),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

/* ---------- Restaurar ---------- */
export function useRestaurar<T>(recurso: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) =>
      apiFetch<T>(`/${recurso}/${codigo}/restaurar`, { method: 'POST' }),
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}