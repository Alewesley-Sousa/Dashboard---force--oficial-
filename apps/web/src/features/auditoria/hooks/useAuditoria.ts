import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export type EventoAuditoria = 'requisicao' | 'login' | 'login_falhou' | 'logout' | 'senha_alterada';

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
