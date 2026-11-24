import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CampoSync, CamposRigidos, EntidadeSync } from '@force/shared';
import { apiFetch } from '@/lib/api/client';
import type { StatusGoogle } from '@/features/imports/hooks/useGoogleSheets';

export type UltimaSincronizacao = {
  iniciado_em: string;
  concluido_em: string | null;
  sucesso: boolean;
  erro: string | null;
  resumo: Record<string, unknown> | null;
};

export type StatusSincronizacao = {
  google: StatusGoogle;
  intervalo_minutos: number;
  em_andamento: boolean;
  ultima: UltimaSincronizacao | null;
  proxima: string | null;
  ausentes_pendentes: number;
  mudancas_pendentes: number;
};

export type ItemAusente = {
  id: number;
  entidade: EntidadeSync;
  codigo: string;
  descricao: string;
  estado: 'pendente' | 'mantido';
  detectado_em: string;
};

export type MudancaPendente = {
  id: number;
  entidade: EntidadeSync;
  codigo: string;
  campo: string;
  valor_atual: unknown;
  valor_novo: unknown;
  origem: 'google' | 'manual';
  criado_em: string;
  atualizado_em: string;
};

export type ConfigRigidos = {
  rigidos: CamposRigidos;
  opcoes: Record<Exclude<EntidadeSync, 'evento'>, CampoSync[]>;
};

const RAIZ = ['sincronizacao'] as const;

export function useStatusSincronizacao() {
  return useQuery({
    queryKey: [...RAIZ, 'status'],
    queryFn: () => apiFetch<StatusSincronizacao>('/sincronizacao/status'),
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

export function useAusentes() {
  return useQuery({
    queryKey: [...RAIZ, 'ausentes'],
    queryFn: () => apiFetch<{ pendentes: ItemAusente[]; mantidos: ItemAusente[] }>('/sincronizacao/ausentes'),
    staleTime: 15_000,
  });
}

export function useMudancas() {
  return useQuery({
    queryKey: [...RAIZ, 'mudancas'],
    queryFn: () => apiFetch<{ itens: MudancaPendente[] }>('/sincronizacao/mudancas'),
    staleTime: 15_000,
  });
}

export function useConfigRigidos() {
  return useQuery({
    queryKey: [...RAIZ, 'campos-rigidos'],
    queryFn: () => apiFetch<ConfigRigidos>('/sincronizacao/campos-rigidos'),
  });
}

/** Mutação simples: chama o endpoint e recarrega tudo que depende da sincronização. */
function useAcao<V>(caminho: (v: V) => string, metodo: 'POST' | 'PUT' = 'POST', corpo?: (v: V) => unknown) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: V) =>
      apiFetch<unknown>(caminho(v), { method: metodo, ...(corpo ? { body: corpo(v) } : {}) }),
    onSuccess: () => {
      // Aceitar ou mandar para a lixeira altera dados de outras telas.
      void qc.invalidateQueries();
    },
  });
}

export const useManterAusente = () => useAcao<number>((id) => `/sincronizacao/ausentes/${id}/manter`);
export const useReabrirAusente = () => useAcao<number>((id) => `/sincronizacao/ausentes/${id}/reabrir`);
export const useAusenteParaLixeira = () => useAcao<number>((id) => `/sincronizacao/ausentes/${id}/lixeira`);
export const useAceitarMudanca = () => useAcao<number>((id) => `/sincronizacao/mudancas/${id}/aceitar`);
export const useRejeitarMudanca = () => useAcao<number>((id) => `/sincronizacao/mudancas/${id}/rejeitar`);
export const useAceitarTodas = () => useAcao<void>(() => '/sincronizacao/mudancas/aceitar-todas');
export const useRejeitarTodas = () => useAcao<void>(() => '/sincronizacao/mudancas/rejeitar-todas');
export const useSalvarRigidos = () =>
  useAcao<CamposRigidos>(
    () => '/sincronizacao/campos-rigidos',
    'PUT',
    (v) => v,
  );

export type AcaoLote = 'manter' | 'reabrir' | 'lixeira';
export type ResultadoLote = { ok: number; falhas: Array<{ id: number; erro: string }> };

export function useAusentesEmLote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { ids: number[]; acao: AcaoLote }) =>
      apiFetch<ResultadoLote>('/sincronizacao/ausentes/lote', { method: 'POST', body: v }),
    onSuccess: () => void qc.invalidateQueries(),
  });
}
