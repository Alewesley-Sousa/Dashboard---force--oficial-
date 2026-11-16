import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const TONS = {
  ver: 'hover:bg-accent/10 hover:text-accent',
  editar: 'hover:bg-accent-soft hover:text-accent',
  perigo: 'hover:bg-d/15 hover:text-d',
} as const;

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Cor do hover: `ver`/`editar` (destaque) ou `perigo` (excluir). */
  tom: keyof typeof TONS;
};

/** Botão quadrado só de ícone (28px; 40px em telas de toque). */
export function BotaoIcone({ tom, type = 'button', className, ...rest }: Props) {
  return (
    <button
      type={type}
      className={cn(
        'flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition',
        TONS[tom],
        className,
      )}
      {...rest}
    />
  );
}
