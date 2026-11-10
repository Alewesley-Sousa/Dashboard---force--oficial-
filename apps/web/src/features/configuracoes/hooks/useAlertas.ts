import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RegraAlerta } from '@force/shared';
import { apiFetch } from '@/lib/api/client';

export type AlertaSalvo = RegraAlerta & {
  id: number;
  ativa: boolean;
  criado_em: string;
  atualizado_em: string;
};

export type ResultadoTeste = { total: number; amostra: string[]; mensagens: string[] };

const CHAVE = ['alertas'] as const;

export function useAlertas() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => apiFetch<{ items: AlertaSalvo[] }>('/alertas').then((r) => r.items),
    staleTime: 30_000,
  });
}

function useAposMudar() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: CHAVE });
    void qc.invalidateQueries({ queryKey: ['notificacoes'] });
  };
}

/** Rascunho vindo do editor: os valores ainda podem ser texto (ex.: "3,5"). */
export type RascunhoAlerta = Omit<RegraAlerta, 'condicoes'> & { condicoes: unknown[] };

export function useSalvarAlerta() {
  const aposMudar = useAposMudar();
  return useMutation({
    mutationFn: ({ id, ...regra }: RascunhoAlerta & { id?: number }) =>
      id === undefined
        ? apiFetch<AlertaSalvo>('/alertas', { method: 'POST', body: regra })
        : apiFetch<AlertaSalvo>(`/alertas/${id}`, { method: 'PATCH', body: regra }),
    onSuccess: aposMudar,
  });
}

export function useAlternarAlerta() {
  const aposMudar = useAposMudar();
  return useMutation({
    mutationFn: ({ id, ativa }: { id: number; ativa: boolean }) =>
      apiFetch<AlertaSalvo>(`/alertas/${id}`, { method: 'PATCH', body: { ativa } }),
    onSuccess: aposMudar,
  });
}

export function useExcluirAlerta() {
  const aposMudar = useAposMudar();
  return useMutation({
    mutationFn: (id: number) => apiFetch<void>(`/alertas/${id}`, { method: 'DELETE' }),
    onSuccess: aposMudar,
  });
}

export function useTestarAlerta() {
  return useMutation({
    mutationFn: (regra: RascunhoAlerta) =>
      apiFetch<ResultadoTeste>('/alertas/testar', { method: 'POST', body: regra }),
  });
}
