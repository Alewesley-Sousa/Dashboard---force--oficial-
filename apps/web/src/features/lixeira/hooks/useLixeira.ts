import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { AtivoResponse } from '@/features/ativos/hooks/useAtivosMutations';
import type { SubAtivoResponse } from '@/features/sub-ativos/hooks/useSubAtivosMutations';
import type { PneuResponse } from '@/features/pneus/hooks/usePneusMutations';
import type { EventoResponse } from '@/features/eventos/hooks/useEventosMutations';
import { LIXEIRA_ANTIGA_DIAS } from '@force/shared';

export type TipoLixeira = 'ativos' | 'sub-ativos' | 'pneus' | 'eventos';

export type RespostaLista<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type ItemGenerico = {
  id: number | string;
  codigo: string;
  descricao: string;
  excluido_em: string;
  detalhes?: Record<string, string | null | undefined>;
};

/* ============================================================
   HOOKS POR ENTIDADE — com paginação server-side
   ============================================================ */

type OpcoesLista = {
  page?: number;
  pageSize?: number;
};

export function useListarAtivosExcluidos(opcoes?: OpcoesLista) {
  return useQuery({
    queryKey: ['lixeira-ativos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista<AtivoResponse>>('/ativos', {
        query: {
          somenteExcluidos: 'true',
          page: opcoes?.page ?? 1,
          pageSize: opcoes?.pageSize ?? 20,
        },
      }),
    staleTime: 15_000,
  });
}

export function useListarSubAtivosExcluidos(opcoes?: OpcoesLista) {
  return useQuery({
    queryKey: ['lixeira-sub-ativos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista<SubAtivoResponse>>('/sub-ativos', {
        query: {
          somenteExcluidos: 'true',
          page: opcoes?.page ?? 1,
          pageSize: opcoes?.pageSize ?? 20,
        },
      }),
    staleTime: 15_000,
  });
}

export function useListarPneusExcluidos(opcoes?: OpcoesLista) {
  return useQuery({
    queryKey: ['lixeira-pneus', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista<PneuResponse>>('/pneus', {
        query: {
          somenteExcluidos: 'true',
          page: opcoes?.page ?? 1,
          pageSize: opcoes?.pageSize ?? 20,
        },
      }),
    staleTime: 15_000,
  });
}

export function useListarEventosExcluidos(opcoes?: OpcoesLista) {
  return useQuery({
    queryKey: ['lixeira-eventos', opcoes],
    queryFn: () =>
      apiFetch<RespostaLista<EventoResponse>>('/eventos', {
        query: {
          somenteExcluidos: 'true',
          page: opcoes?.page ?? 1,
          pageSize: opcoes?.pageSize ?? 20,
        },
      }),
    staleTime: 15_000,
  });
}

/* ============================================================
   MUTAÇÃO: RESTAURAR
   ============================================================ */

export function useRestaurar(tipo: TipoLixeira) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (codigo: string) => {
      return apiFetch(`/${tipo}/${codigo}/restaurar`, { method: 'POST' });
    },
    onSuccess: () => {
      qc.invalidateQueries();
    },
  });
}

/* ============================================================
   HELPERS DE APRESENTAÇÃO
   ============================================================ */

export function formatarTempoExcluido(dataISO: string): {
  texto: string;
  diasAtras: number;
} {
  if (!dataISO) return { texto: '—', diasAtras: 0 };
  const d = new Date(dataISO);
  if (isNaN(d.getTime())) return { texto: dataISO, diasAtras: 0 };

  const agora = new Date();
  const diffMs = agora.getTime() - d.getTime();
  const diasAtras = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const horasAtras = Math.floor(diffMs / (1000 * 60 * 60));
  const minutosAtras = Math.floor(diffMs / (1000 * 60));

  if (minutosAtras < 1) return { texto: 'agora mesmo', diasAtras: 0 };
  if (minutosAtras < 60)
    return { texto: `há ${minutosAtras} min`, diasAtras: 0 };
  if (horasAtras < 24)
    return {
      texto: `há ${horasAtras} hora${horasAtras > 1 ? 's' : ''}`,
      diasAtras: 0,
    };
  if (diasAtras < 30)
    return {
      texto: `há ${diasAtras} dia${diasAtras > 1 ? 's' : ''}`,
      diasAtras,
    };
  if (diasAtras < 365) {
    const meses = Math.floor(diasAtras / 30);
    return {
      texto: `há ${meses} ${meses === 1 ? 'mês' : 'meses'}`,
      diasAtras,
    };
  }
  const anos = Math.floor(diasAtras / 365);
  return {
    texto: `há ${anos} ano${anos > 1 ? 's' : ''}`,
    diasAtras,
  };
}

export function corTempoExcluido(diasAtras: number): string {
  if (diasAtras <= 7) return 'text-[#4A9E72]';
  if (diasAtras <= LIXEIRA_ANTIGA_DIAS) return 'text-[#8F6D2E]';
  return 'text-[#B85450]';
}

/* ============================================================
   MAPEADORES — API → ItemGenerico
   ============================================================ */

export function mapearAtivo(a: any): ItemGenerico {
  return {
    id: a.id,
    codigo: a.codigo,
    descricao: `${a.placa ?? '—'} · ${a.tipo ?? '—'}`,
    excluido_em: a.excluido_em ?? '',
    detalhes: {
      Placa: a.placa,
      Contrato: a.contrato,
      Tipo: a.tipo,
      Marca: a.marca,
      Modelo: a.modelo,
      Ano: a.ano?.toString(),
      Titular: a.titular,
      Classe: a.classe,
    },
  };
}

export function mapearSubAtivo(s: any): ItemGenerico {
  return {
    id: s.id,
    codigo: s.codigo,
    descricao: `${s.tipo ?? '—'} · pai: ${s.ativo_pai_codigo ?? '—'}`,
    excluido_em: s.excluido_em ?? '',
    detalhes: {
      'Ativo pai': s.ativo_pai_codigo,
      Tipo: s.tipo,
      Marca: s.marca,
      Modelo: s.modelo,
      Status: s.status,
      Classe: s.classe,
      Observações: s.observacoes,
    },
  };
}

export function mapearPneu(p: any): ItemGenerico {
  return {
    id: p.id,
    codigo: p.codigo,
    descricao: `${p.eixo ?? '—'} · ${p.lado ?? '—'}`,
    excluido_em: p.excluido_em ?? '',
    detalhes: {
      'Ativo pai': p.ativo_pai_codigo,
      Eixo: p.eixo,
      Lado: p.lado,
      Marca: p.marca,
      Medida: p.medida,
      DOT: p.dot,
      Sulco: p.sulco_atual,
    },
  };
}

export function mapearEvento(e: any): ItemGenerico {
  return {
    id: e.id,
    codigo: e.codigo ?? `ID ${e.id}`,
    descricao: `${e.tipo} · ${e.data_evento}`,
    excluido_em: e.excluido_em ?? '',
    detalhes: {
      Data: e.data_evento,
      Tipo: e.tipo,
      Ativo: e.ativo_codigo,
      'Sub-ativo': e.sub_ativo_codigo,
      Status: e.status,
      Responsável: e.responsavel,
      Descrição: e.descricao,
    },
  };
}