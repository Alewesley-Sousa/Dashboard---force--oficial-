import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { EventoResponse } from './useEventosMutations';

type RespostaLista = {
  items: EventoResponse[];
  total: number;
  page: number;
  pageSize: number;
};

export function useListarEventos(opcoes?: {
  ativo?: string;
  sub_ativo?: string;
  page?: number;
  pageSize?: number;
  incluirExcluidos?: boolean;
}) {
  return useQuery({
    queryKey: ['eventos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista>('/eventos', {
        query: {
          ativo: opcoes?.ativo,
          sub_ativo: opcoes?.sub_ativo,
          page: opcoes?.page,
          pageSize: opcoes?.pageSize,
          incluirExcluidos: opcoes?.incluirExcluidos ? 'true' : undefined,
        },
      }),
    staleTime: 15_000,
  });
}

export function useEventoDetalhe(idOuCodigo: string | number | null | undefined) {
  return useQuery({
    queryKey: ['evento', idOuCodigo],
    queryFn: () => apiFetch<EventoResponse>(`/eventos/${idOuCodigo}`),
    enabled: !!idOuCodigo,
    staleTime: 15_000,
  });
}

/* ============================================================
   TIPOS DE OPÇÕES
   ============================================================ */

export type AtivoOpcao = {
  codigo: string;
  placa: string | null;
  contrato: string | null;
  tipo: string | null;
};

export type SubAtivoOpcao = {
  codigo: string;
  tipo: string | null;
  ativo_pai_codigo: string;
  marca: string | null;
};

export type OpcoesEventos = {
  ativos: AtivoOpcao[];
  sub_ativos: SubAtivoOpcao[];
  tipos: string[];
  responsaveis: string[];
  status: string[];
};

type RespostaAtivos = {
  items: Array<{
    id: number;
    codigo: string;
    placa: string | null;
    contrato: string | null;
    tipo: string | null;
    excluido_em: string | null;
  }>;
  total: number;
};

type RespostaSubAtivos = {
  items: Array<{
    id: number;
    codigo: string;
    tipo: string | null;
    marca: string | null;
    ativo_pai_codigo: string;
    excluido_em: string | null;
  }>;
  total: number;
};

/* ============================================================
   HOOK DE OPÇÕES (para o formulário)
   ============================================================ */

export function useOpcoesEventos() {
  return useQuery({
    queryKey: ['eventos-opcoes'],
    queryFn: async (): Promise<OpcoesEventos> => {
      // Busca paralela: ativos, sub-ativos, eventos (para inferir tipos/responsáveis)
      const [ativosRes, subAtivosRes, eventosRes] = await Promise.all([
        // CORREÇÃO: /ativos retorna `items`, /ativos/opcoes retorna só listas auxiliares
        apiFetch<RespostaAtivos>('/ativos', {
          query: { pageSize: 500 },
        }).catch(() => ({ items: [], total: 0 } as RespostaAtivos)),

        apiFetch<RespostaSubAtivos>('/sub-ativos', {
          query: { pageSize: 500 },
        }).catch(() => ({ items: [], total: 0 } as RespostaSubAtivos)),

        apiFetch<RespostaLista>('/eventos', {
          query: { pageSize: 200 },
        }).catch(
          () => ({ items: [], total: 0, page: 1, pageSize: 200 } as RespostaLista),
        ),
      ]);

      // Mapeia ativos (só os não excluídos)
      const ativos: AtivoOpcao[] = ativosRes.items
        .filter((a) => !a.excluido_em)
        .map((a) => ({
          codigo: a.codigo,
          placa: a.placa,
          contrato: a.contrato,
          tipo: a.tipo,
        }));

      // Mapeia sub-ativos (só os não excluídos)
      const sub_ativos: SubAtivoOpcao[] = subAtivosRes.items
        .filter((s) => !s.excluido_em)
        .map((s) => ({
          codigo: s.codigo,
          tipo: s.tipo,
          ativo_pai_codigo: s.ativo_pai_codigo,
          marca: s.marca,
        }));

      // Infere tipos e responsáveis a partir dos eventos existentes
      const tiposSet = new Set<string>();
      const responsaveisSet = new Set<string>();
      const statusSet = new Set<string>();

      eventosRes.items.forEach((e) => {
        if (e.tipo) tiposSet.add(e.tipo);
        if (e.responsavel) responsaveisSet.add(e.responsavel);
        if (e.status) statusSet.add(e.status);
      });

      return {
        ativos,
        sub_ativos,
        tipos: Array.from(tiposSet).sort(),
        responsaveis: Array.from(responsaveisSet).sort(),
        status: Array.from(statusSet).sort(),
      };
    },
    staleTime: 60_000,
  });
}

/* ============================================================
   VERIFICAÇÕES PONTUAIS (usadas no validarEtapa)
   ============================================================ */

export async function verificarAtivo(codigo: string): Promise<boolean> {
  try {
    await apiFetch(`/ativos/${encodeURIComponent(codigo)}`);
    return true;
  } catch {
    return false;
  }
}

export async function verificarSubAtivo(codigo: string): Promise<boolean> {
  try {
    await apiFetch(`/sub-ativos/${encodeURIComponent(codigo)}`);
    return true;
  } catch {
    return false;
  }
}