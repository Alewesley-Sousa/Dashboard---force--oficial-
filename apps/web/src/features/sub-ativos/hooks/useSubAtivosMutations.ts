import {
  useCriar,
  useEditar,
  useExcluir,
  useRestaurar,
} from '@/lib/api/mutations';
import type { SubAtivoCreate, SubAtivoUpdate } from '@force/shared';

export type SubAtivoResponse = {
  id: number;
  codigo: string;
  ativo_pai_id: number;
  ativo_pai_codigo: string;
  tipo: string | null;
  numero_serie: string | null;
  marca: string | null;
  modelo: string | null;
  status: string | null;
  observacoes: string | null;
  classe: 'A' | 'B' | 'C' | 'D' | 'ND';
  classe_calculada: 'A' | 'B' | 'C' | 'D' | 'ND' | null;
  disponivel: boolean;
  excluido_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

export function useCriarSubAtivo() {
  return useCriar<SubAtivoResponse>('sub-ativos');
}

export function useEditarSubAtivo() {
  return useEditar<SubAtivoResponse>('sub-ativos');
}

export function useExcluirSubAtivo() {
  return useExcluir('sub-ativos');
}

export function useRestaurarSubAtivo() {
  return useRestaurar<SubAtivoResponse>('sub-ativos');
}

export type { SubAtivoCreate, SubAtivoUpdate };