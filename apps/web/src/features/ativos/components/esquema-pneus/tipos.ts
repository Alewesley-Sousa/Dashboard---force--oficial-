

/* ============================================================
   1) TIPOS E CONSTANTES
   ============================================================ */

export type Pneu = {
  id: number;
  codigo: string;
  eixo: string | null;
  lado: string | null;
  posicao: string | null;
  marca: string | null;
  medida: string | null;
  sulco_atual: string | null;
  dot: string | null;
  data_instalacao: string | null;
  km_instalacao: number | null;
  observacoes: string | null;
};

export type RespostaLista = {
  items: Pneu[];
  total: number;
};

export type Props = {
  ativoCodigo: string;
  aberto: boolean;
  onFechar: () => void;
};

export type SaudePneu = 'critico' | 'atencao' | 'bom' | 'sem-dado';

export type EixoParseado = {
  ordem: number;
  rotulo: string;
  tipo: 'direcao' | 'tracao' | 'implemento' | 'reserva' | 'desconhecido';
  pneusEsq: Pneu[];
  pneusDir: Pneu[];
  rodagem: 'simples' | 'dupla';
};

export type VeiculoInfo = {
  tipo: string;
  eixos: number;
  descricao: string;
};

/**
 * Paleta suave — todos os tons com opacidade baixa.
 */
export const PALETA_SUAVE: Record<
  SaudePneu,
  { stroke: string; fill: string; text: string; tint: string }
> = {
  critico: {
    stroke: '#B85450',
    fill: 'rgba(184, 84, 80, 0.12)',
    text: '#8B3A37',
    tint: 'rgba(184, 84, 80, 0.06)',
  },
  atencao: {
    stroke: '#B89040',
    fill: 'rgba(184, 144, 64, 0.14)',
    text: '#8F6D2E',
    tint: 'rgba(184, 144, 64, 0.06)',
  },
  bom: {
    stroke: '#4A9E72',
    fill: 'rgba(74, 158, 114, 0.14)',
    text: '#376F51',
    tint: 'rgba(74, 158, 114, 0.06)',
  },
  'sem-dado': {
    stroke: '#9CA3AF',
    fill: 'rgba(156, 163, 175, 0.10)',
    text: '#6B7280',
    tint: 'rgba(156, 163, 175, 0.05)',
  },
};
