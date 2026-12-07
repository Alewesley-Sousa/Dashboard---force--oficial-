import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export type EventoAuditoria =
  | 'requisicao' | 'login' | 'login_falhou' | 'logout' | 'senha_alterada' | 'acesso_negado' | 'exportacao' | 'limpeza';

export type ItemAuditoria = {
  id: number;
  quando: string;
  usuario_login: string | null;
  evento: EventoAuditoria;
  resumo: string;
  status: number | null;
  entidade: string | null;
  codigo: string | null;
  ip: string | null;
};

export type FiltrosAuditoria = {
  usuario: string;
  evento: '' | EventoAuditoria;
  busca: string;
  de: string;
  ate: string;
  pagina: number;
  porPagina: number;
};

export function useAuditoria(f: FiltrosAuditoria) {
  return useQuery({
    queryKey: ['auditoria', f],
    queryFn: () =>
      apiFetch<{ itens: ItemAuditoria[]; total: number; pagina: number; porPagina: number }>('/auditoria', {
        query: { ...f },
      }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export type ResultadoIntegridade = {
  ok: boolean;
  verificados: number;
  quebra_em: number | null;
  motivo: string | null;
  mais_antigo: string | null;
  total: number;
  retencao_dias: number;
};

export function useVerificarIntegridade() {
  return useMutation({ mutationFn: () => apiFetch<ResultadoIntegridade>('/auditoria/integridade') });
}

/** Endereço do CSV com os mesmos filtros da tela (download por navegação: o cookie de sessão vai junto). */
export function urlExportacao(f: FiltrosAuditoria): string {
  const params = new URLSearchParams();
  for (const k of ['usuario', 'evento', 'busca', 'de', 'ate'] as const) if (f[k]) params.set(k, f[k]);
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
  const qs = params.toString();
  return `${base}/auditoria/exportar.csv${qs ? `?${qs}` : ''}`;
}
