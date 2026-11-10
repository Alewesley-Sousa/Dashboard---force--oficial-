import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CONFIG_PADRAO, type ConfigRegras, type LimitesSulco } from '@force/shared';
import { apiFetch } from '@/lib/api/client';

type RespostaConfig = {
  valores: ConfigRegras;
  padroes: ConfigRegras;
  frase_confirmacao: string;
};

const CHAVE = ['configuracoes'] as const;

export function useConfiguracoes() {
  const q = useQuery({
    queryKey: CHAVE,
    queryFn: () => apiFetch<RespostaConfig>('/configuracoes'),
    staleTime: 60_000,
  });
  // Enquanto carrega (ou se a API falhar), vale o padrão: a tela nunca fica sem regra.
  return { ...q, config: q.data?.valores ?? CONFIG_PADRAO, padroes: q.data?.padroes ?? CONFIG_PADRAO };
}

export function useLimitesSulco(): LimitesSulco {
  const { config } = useConfiguracoes();
  return { critico: config.sulco_critico_mm, atencao: config.sulco_atencao_mm };
}

/** Salva e atualiza tudo que depende das regras (telas e notificações). */
export function useSalvarConfiguracoes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { valores: Partial<ConfigRegras>; confirmacao?: string }) =>
      apiFetch<{ valores: ConfigRegras }>('/configuracoes', { method: 'PUT', body: p }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CHAVE });
      void qc.invalidateQueries({ queryKey: ['notificacoes'] });
      void qc.invalidateQueries({ queryKey: ['backups'] });
    },
  });
}

export function useRestaurarPadroes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (confirmacao: string) =>
      apiFetch<{ valores: ConfigRegras }>('/configuracoes', { method: 'DELETE', body: { confirmacao } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CHAVE });
      void qc.invalidateQueries({ queryKey: ['notificacoes'] });
      void qc.invalidateQueries({ queryKey: ['backups'] });
    },
  });
}
