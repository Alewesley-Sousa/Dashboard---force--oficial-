import { type Classe } from '@/lib/classes-config';

/* ============================================================
   TIPOS
   ============================================================ */

export type Ativo = {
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
  classe: Classe;
  classe_calculada: Classe | null;
  pendencias_abertas: string | null;
  link_checklist: string | null;
  disponivel: boolean;
  excluido_em: string | null;
  subAtivos?: Array<{ id: number; codigo: string; classe: Classe }>;
};

export type Evento = {
  id: number;
  codigo: string | null;
  data_evento: string;
  tipo: string;
  descricao: string;
  status: string | null;
  classe_momento: string | null;
};

export type RespostaEventos = { items: Evento[]; total: number };
export type RespostaSimples = { total: number };
export type Aba = 'visao-geral' | 'sub-ativos' | 'pneus';

export type Props = {
  ativoCodigo: string | null;
  aberto: boolean;
  onFechar: () => void;
  onEditar: (codigo: string) => void;
  onExcluir: (codigo: string) => void;
};
