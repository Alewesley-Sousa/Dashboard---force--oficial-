/**
 * Classes de criticidade. A definição vive em `@force/shared`; este arquivo
 * só mantém os nomes usados pelo frontend.
 */
export {
  CLASSES,
  CORES as CORES_CLASSE,
  LABELS as LABELS_CLASSE,
  LEGENDAS as LEGENDAS_CLASSE,
  ORDEM_CLASSE,
  type Classe,
} from '@force/shared';

/** Cor do selo de "dias em aberto": ≥180 vermelho, ≥60 laranja, senão neutro. */
export function classeDias(dias: number): string {
  if (dias >= 180) return 'bg-d/20 text-[#ff9e9e]';
  if (dias >= 60) return 'bg-c/20 text-[#ffb07e]';
  return 'bg-border text-text-sec';
}
