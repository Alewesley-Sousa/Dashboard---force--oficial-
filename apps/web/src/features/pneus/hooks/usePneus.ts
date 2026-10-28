import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { PneuResponse } from './usePneusMutations';

type RespostaLista = {
  items: PneuResponse[];
  total: number;
  page: number;
  pageSize: number;
};

export type FiltrosPneus = {
  ativo?: string;
  eixo?: string;
  lado?: string;
  dotMin?: number;
  dotMax?: number;
  sulcoMin?: number;
  sulcoMax?: number;
  situacao?: 'instalados' | 'estoque';
};

export function useListarPneus(opcoes?: {
  filtros?: FiltrosPneus;
  page?: number;
  pageSize?: number;
  incluirExcluidos?: boolean;
}) {
  const f = opcoes?.filtros ?? {};

  return useQuery({
    queryKey: ['pneus', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista>('/pneus', {
        query: {
          ativo: f.ativo,
          eixo: f.eixo,
          lado: f.lado,
          dotMin: f.dotMin,
          dotMax: f.dotMax,
          sulcoMin: f.sulcoMin,
          sulcoMax: f.sulcoMax,
          situacao: f.situacao,
          page: opcoes?.page,
          pageSize: opcoes?.pageSize,
          incluirExcluidos: opcoes?.incluirExcluidos ? 'true' : undefined,
        },
      }),
    staleTime: 15_000,
  });
}

export function usePneuDetalhe(codigo: string | null | undefined) {
  return useQuery({
    queryKey: ['pneu', codigo],
    queryFn: () => apiFetch<PneuResponse>(`/pneus/${codigo}`),
    enabled: !!codigo,
    staleTime: 15_000,
  });
}

export type OpcoesPneus = {
  ativos: Array<{
    codigo: string;
    placa: string | null;
    contrato: string | null;
    tipo: string | null;
  }>;
  marcas: string[];
  medidas: string[];
  eixos: string[];
  lados: string[];
};

export function useOpcoesPneus() {
  return useQuery({
    queryKey: ['pneus-opcoes'],
    queryFn: () => apiFetch<OpcoesPneus>('/pneus/opcoes'),
    staleTime: 60_000,
  });
}

export type ProximoCodigoPneu = { codigo: string };

export function useProximoCodigoPneu(habilitado = true) {
  return useQuery({
    queryKey: ['pneus-proximo-codigo'],
    queryFn: () => apiFetch<ProximoCodigoPneu>('/pneus/proximo-codigo'),
    enabled: habilitado,
    staleTime: 0,
  });
}

export async function verificarAtivoPaiPneu(
  codigo: string,
): Promise<{ codigo: string; placa: string | null } | null> {
  try {
    const ativo = await apiFetch<{ codigo: string; placa: string | null }>(
      `/ativos/${encodeURIComponent(codigo)}`,
    );
    return ativo;
  } catch {
    return null;
  }
}