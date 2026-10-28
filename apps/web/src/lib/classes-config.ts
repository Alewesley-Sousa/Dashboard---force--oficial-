export const CLASSES = ['A', 'B', 'C', 'D', 'ND'] as const;
export type Classe = (typeof CLASSES)[number];

export const CORES_CLASSE: Record<Classe, string> = {
  A: '#2FBF71',
  B: '#E0C341',
  C: '#E08A3C',
  D: '#D94A4A',
  ND: '#B0B7C3',
};

export const LABELS_CLASSE: Record<Classe, string> = {
  A: 'A',
  B: 'B',
  C: 'C',
  D: 'D',
  ND: 'N/D',
};

export const LEGENDAS_CLASSE: Record<Classe, string> = {
  A: 'A — Apto',
  B: 'B — Apto c/ pendências',
  C: 'C — Crítico',
  D: 'D — Inapto',
  ND: 'N/D — Não definido',
};

export const ORDEM_CLASSE: Record<Classe, number> = {
  D: 0,
  C: 1,
  B: 2,
  A: 3,
  ND: 4,
};