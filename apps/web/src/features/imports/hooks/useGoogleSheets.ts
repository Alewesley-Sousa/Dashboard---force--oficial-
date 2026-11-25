import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { ResumoImportTudo } from './useImportar';

export type StatusGoogle = {
  configurado: boolean;
  /** E-mail com o qual a planilha deve ser compartilhada. */
  conta?: string;
  /** O que falta configurar, quando `configurado` é false. */
  faltando?: string;
};

export type RespostaSincronizacao = {
  origem: 'google';
  arquivo: string;
  bytes: number;
  resultado: ResumoImportTudo;
  /** Itens do sistema que não estão mais na planilha, por tipo (null = aba sem códigos, ignorada). */
  ausentes: Record<string, { pendentes: number; novos: number } | null>;
  ausentes_pendentes: number;
  mudancas_pendentes: number;
};

export function useStatusGoogle() {
  return useQuery({
    queryKey: ['imports', 'google-status'],
    queryFn: () => apiFetch<StatusGoogle>('/imports/google/status'),
    staleTime: 60_000,
  });
}

export function useSincronizarGoogle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<RespostaSincronizacao>('/imports/google/sincronizar', { method: 'POST' }),
    onSuccess: () => {
      // Mesmo comportamento do envio manual: tudo que depende dos dados é recarregado.
      void qc.invalidateQueries();
    },
  });
}
