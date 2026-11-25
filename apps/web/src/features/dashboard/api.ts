import { apiFetch } from '@/lib/api/client';
import type { Filtros } from '@/stores/filter-store';

/* ---------- Tipos de resposta ---------- */

export type KpiCard = { valor: number; contexto: string; contextoAtivo: boolean };
export type KpisResponse = {
  ativos: KpiCard;
  subativos: KpiCard;
  eventos: KpiCard;
  bloqueados: KpiCard;
};

export type ContagemClasses = { A: number; B: number; C: number; D: number; ND: number };
export type ClassesResponse = { ativos: ContagemClasses; subativos: ContagemClasses };

export type ContratoLinha = { contrato: string; classes: ContagemClasses; total: number };
export type ContratosResponse = { itens: ContratoLinha[] };

export type DisponibilidadeResponse = {
  disponivel: number;
  indisponivel: number;
  nd: number;
  total: number;
  percentual: number;
  semIndisponiveis: boolean;
  contexto: string;
  contextoAtivo: boolean;
  base: {
    classificados: number;
    semClassificacao: number;
  };
  composicao: {
    A: number;
    B: number;
    C: number;
  };
};

export type ItemTop = {
  id: number;
  codigo: string;
  placa: string | null;
  ativoPai: string | null;
  classe: 'A' | 'B' | 'C' | 'D' | 'ND';
  classeCalculada: 'A' | 'B' | 'C' | 'D' | 'ND' | null;
  disponivel: boolean;
  contrato: string | null;
  diasEmAberto: number;
  recomendacao: string | null;
  dataEventoMaisAntigo: string | null;
};

export type TopResponse = { itens: ItemTop[] };

/* ---------- Helper de query ---------- */

function queryDeFiltros(f: Filtros) {
  return {
    contrato: f.contrato !== 'todos' ? f.contrato : undefined,
    classe: f.classe !== 'todas' ? f.classe : undefined,
    foco: f.focoId ?? undefined,
  };
}

/* ---------- Dashboard ---------- */

export function getKpis(f: Filtros) {
  return apiFetch<KpisResponse>('/dashboard/kpis', { query: queryDeFiltros(f) });
}

export function getClasses(f: Filtros) {
  return apiFetch<ClassesResponse>('/dashboard/classes', { query: queryDeFiltros(f) });
}

export function getContratos(f: Filtros) {
  return apiFetch<ContratosResponse>('/dashboard/contratos', { query: queryDeFiltros(f) });
}

export function getHeatmap(f: Filtros) {
  return apiFetch<ContratosResponse>('/dashboard/heatmap', { query: queryDeFiltros(f) });
}

export function getDisponibilidade(f: Filtros) {
  return apiFetch<DisponibilidadeResponse>('/dashboard/disponibilidade', { query: queryDeFiltros(f) });
}

export function getTopAtivos(f: Filtros) {
  return apiFetch<TopResponse>('/dashboard/top-ativos', { query: queryDeFiltros(f) });
}

export function getTopSubativos(f: Filtros) {
  return apiFetch<TopResponse>('/dashboard/top-subativos', { query: queryDeFiltros(f) });
}