import {
  useCriar,
  useEditar,
  useExcluir,
  useRestaurar,
} from '@/lib/api/mutations';
import type { PneuCreate, PneuUpdate } from '@force/shared';

export type PneuResponse = {
  id: number;
  codigo: string;
  ativo_pai_id: number | null;
  ativo_pai_codigo: string | null;
  eixo: string | null;
  lado: string | null;
  posicao: string | null;
  marca: string | null;
  medida: string | null;
  dot: string | null;
  sulco_atual: string | null;
  data_instalacao: string | null;
  km_instalacao: number | null;
  observacoes: string | null;
  excluido_em: string | null;
};

export function useCriarPneu() {
  return useCriar<PneuResponse>('pneus');
}

export function useEditarPneu() {
  return useEditar<PneuResponse>('pneus');
}

export function useExcluirPneu() {
  return useExcluir('pneus');
}

export function useRestaurarPneu() {
  return useRestaurar<PneuResponse>('pneus');
}

export type { PneuCreate, PneuUpdate };