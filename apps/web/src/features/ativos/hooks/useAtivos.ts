import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { AtivoResponse } from './useAtivosMutations';

type RespostaLista = {
  items: AtivoResponse[];
  total: number;
  page: number;
  pageSize: number;
};

export function useListarAtivos(opcoes?: {
  page?: number;
  pageSize?: number;
  incluirExcluidos?: boolean;
}) {
  return useQuery({
    queryKey: ['ativos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista>('/ativos', {
        query: {
          page: opcoes?.page,
          pageSize: opcoes?.pageSize,
          incluirExcluidos: opcoes?.incluirExcluidos ? 'true' : undefined,
        },
      }),
    staleTime: 15_000,
  });
}

export function useAtivoDetalhe(codigo: string | null | undefined) {
  return useQuery({
    queryKey: ['ativo', codigo],
    queryFn: () => apiFetch<AtivoResponse>(`/ativos/${codigo}`),
    enabled: !!codigo,
    staleTime: 15_000,
  });
}

export type OpcoesAtivos = {
  contratos: string[];
  tipos: string[];
  status: string[];
};

export function useOpcoesAtivos() {
  return useQuery({
    queryKey: ['ativos-opcoes'],
    queryFn: () => apiFetch<OpcoesAtivos>('/ativos/opcoes'),
    staleTime: 60_000,
  });
}

export type TipoPosse = 'proprio' | 'terceirizado';

export type ProximoCodigoResposta = {
  codigo: string;
  tipo_posse: TipoPosse;
};

export function useProximoCodigoAtivo(tipo_posse: TipoPosse, habilitado = true) {
  return useQuery({
    queryKey: ['ativos-proximo-codigo', tipo_posse],
    queryFn: () =>
      apiFetch<ProximoCodigoResposta>('/ativos/proximo-codigo', {
        query: { tipo_posse },
      }),
    enabled: habilitado,
    staleTime: 0, // sempre busca de novo (evita código "velho" se criou recente)
  });
}