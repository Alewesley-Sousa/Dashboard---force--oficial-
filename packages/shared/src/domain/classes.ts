/**
 * @module @force/shared/domain/classes
 *
 * Classes de criticidade (A/B/C/D/ND) e utilitários de cor/label.
 *
 * A classificação indica saúde do ativo:
 * - `A` (verde) — ótimo estado
 * - `B` (amarelo) — atenção
 * - `C` (laranja) — degradado
 * - `D` (vermelho) — crítico
 * - `ND` (cinza) — não definido (planilha sem classe)
 *
 * `CORES` e `LABELS` são usados no frontend (badges, gráficos).
 */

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

/** Texto longo de cada classe (legendas, filtros, formulários). */
export const LEGENDAS: Record<Classe, string> = {
  A: 'A — Apto',
  B: 'B — Apto c/ pendências',
  C: 'C — Crítico',
  D: 'D — Inapto',
  ND: 'N/D — Não definido',
};

/** Ordem de gravidade para listas "piores primeiro" (menor = mais grave). */
export const ORDEM_CLASSE: Record<Classe, number> = {
  D: 0,
  C: 1,
  B: 2,
  A: 3,
  ND: 4,
};

export function labelClasse(c: Classe): string {
  return LABELS[c];
}