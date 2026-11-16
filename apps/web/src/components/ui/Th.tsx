import type { ThHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Props = ThHTMLAttributes<HTMLTableCellElement> & {
  /** Espaçamento reduzido (tabelas densas). */
  compacto?: boolean;
  /** Alinha o texto à direita (ex.: coluna "Ações"). */
  direita?: boolean;
  /** Permite quebrar o texto do título em mais de uma linha. */
  quebra?: boolean;
};

/** Cabeçalho de coluna padrão das tabelas. */
export function Th({ compacto, direita, quebra, className, ...rest }: Props) {
  return (
    <th
      className={cn(
        'text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec',
        compacto ? 'px-1.5 py-2' : 'px-3 py-2.5',
        direita ? 'text-right' : 'text-left',
        !quebra && 'whitespace-nowrap',
        className,
      )}
      {...rest}
    />
  );
}
