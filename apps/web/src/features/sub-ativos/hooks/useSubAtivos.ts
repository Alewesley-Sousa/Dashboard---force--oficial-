import { useQuery } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api/client';
import type { SubAtivoResponse } from './useSubAtivosMutations';

type RespostaLista = {
  items: SubAtivoResponse[];
  total: number;
  page: number;
  pageSize: number;
};

export function useListarSubAtivos(opcoes?: {
  page?: number;
  pageSize?: number;
  incluirExcluidos?: boolean;
}) {
  return useQuery({
    queryKey: ['sub-ativos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista>('/sub-ativos', {
        query: {
          page: opcoes?.page,
          pageSize: opcoes?.pageSize,
          incluirExcluidos: opcoes?.incluirExcluidos ? 'true' : undefined,
        },
      }),
    staleTime: 15_000,
  });
}

export function useSubAtivoDetalhe(codigo: string | null | undefined) {
  return useQuery({
    queryKey: ['sub-ativo', codigo],
    queryFn: () => apiFetch<SubAtivoResponse>(`/sub-ativos/${codigo}`),
    enabled: !!codigo,
    staleTime: 15_000,
  });
}

export type OpcoesSubAtivos = {
  ativos: Array<{
    codigo: string;
    placa: string | null;
    contrato: string | null;
    tipo: string | null;
  }>;
  tipos: string[];
  marcas: string[];
  modelos: string[];
};

export function useOpcoesSubAtivos() {
  return useQuery({
    queryKey: ['sub-ativos-opcoes'],
    queryFn: () => apiFetch<OpcoesSubAtivos>('/sub-ativos/opcoes'),
    staleTime: 60_000,
  });
}

export type ProximoCodigoSubAtivo = { codigo: string };

export function useProximoCodigoSubAtivo(habilitado = true) {
  return useQuery({
    queryKey: ['sub-ativos-proximo-codigo'],
    queryFn: () =>
      apiFetch<ProximoCodigoSubAtivo>('/sub-ativos/proximo-codigo'),
    enabled: habilitado,
    staleTime: 0,
  });
}

/**
 * Verifica se um código de ativo existe (e não está excluído).
 * Retorna o ativo se existir, ou null se não.
 * Não é hook — pode ser chamado dentro de validarEtapa.
 */
export async function verificarAtivoPai(
  codigo: string,
): Promise<{ codigo: string; placa: string | null } | null> {
  try {
    const ativo = await apiFetch<{
      codigo: string;
      placa: string | null;
    }>(`/ativos/${encodeURIComponent(codigo)}`);
    return ativo;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    // Re-lança erros que não sejam 404 (rede, 500, etc.)
    throw err;
  }
}