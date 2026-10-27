export const CLASSES = ['A', 'B', 'C', 'D', 'ND'] as const;
export type Classe = (typeof CLASSES)[number];

export const CORES: Record<Classe, string> = {
  A: '#2FBF71',
  B: '#E0C341',
  C: '#E08A3C',
  D: '#D94A4A',
  ND: '#B0B7C3',
};

export const LABELS: Record<Classe, string> = {
  A: 'A', B: 'B', C: 'C', D: 'D', ND: 'N/D',
};

export function labelClasse(c: Classe): string {
  return LABELS[c];
}