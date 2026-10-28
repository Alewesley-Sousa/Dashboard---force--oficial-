import {
  useCriar,
  useEditar,
  useExcluir,
  useRestaurar,
} from '@/lib/api/mutations';
import type { AtivoCreate, AtivoUpdate } from '@force/shared';

export type AtivoResponse = {
  id: number;
  codigo: string;
  placa: string | null;
  contrato: string | null;
  chassi: string | null;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  titular: string | null;
  status: string | null;
  tipo_posse: 'proprio' | 'terceirizado' | null;
  classe: 'A' | 'B' | 'C' | 'D' | 'ND';
  classe_calculada: 'A' | 'B' | 'C' | 'D' | 'ND' | null;
  pendencias_abertas: string | null;
  link_checklist: string | null;
  disponivel: boolean;
  excluido_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

export function useCriarAtivo() {
  return useCriar<AtivoResponse>('ativos');
}

export function useEditarAtivo() {
  return useEditar<AtivoResponse>('ativos');
}

export function useExcluirAtivo() {
  return useExcluir('ativos');
}

export function useRestaurarAtivo() {
  return useRestaurar<AtivoResponse>('ativos');
}

/* Tipos de input — re-exportados para conveniência */
export type { AtivoCreate, AtivoUpdate };