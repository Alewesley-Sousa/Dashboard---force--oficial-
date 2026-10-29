import {
  useCriar,
  useEditar,
  useExcluir,
  useRestaurar,
} from '@/lib/api/mutations';
import type { EventoCreate, EventoUpdate } from '@force/shared';

export type EventoResponse = {
  id: number;
  codigo: string | null;
  data_evento: string;
  ativo_id: number | null;
  sub_ativo_id: number | null;
  ativo_codigo: string | null;
  sub_ativo_codigo: string | null;
  tipo: string;
  descricao: string;
  diagnostico: string | null;
  classe_momento: 'A' | 'B' | 'C' | 'D' | null;
  recomendacao: string | null;
  prazo: string | null;
  responsavel: string | null;
  status: string | null;
  validado_por: string | null;
  evidencia_link: string | null;
  observacoes: string | null;
  excluido_em: string | null;
  criado_em: string;
};

export function useCriarEvento() {
  return useCriar<EventoResponse>('eventos');
}

export function useEditarEvento() {
  return useEditar<EventoResponse>('eventos');
}

export function useExcluirEvento() {
  return useExcluir('eventos');
}

export function useRestaurarEvento() {
  return useRestaurar<EventoResponse>('eventos');
}

export type { EventoCreate, EventoUpdate };