import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  titulo: string;
  children: ReactNode;
  destaque?: boolean;
};

/**
 * Acordeão só para telas pequenas: abaixo de `lg` o conteúdo começa recolhido
 * e abre pelo botão. A partir de `lg` o botão some e o conteúdo aparece sempre.
 */
export function Secao({ titulo, children, destaque = false }: Props) {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        className={cn(
          'flex min-h-10 w-full items-center justify-between rounded border px-2.5 text-[0.65625rem] font-semibold lg:hidden',
          destaque ? 'border-accent/30 bg-accent/[0.05] text-accent' : 'border-border-sub bg-subcard text-text-sec',
        )}
      >
        {titulo}
        <ChevronDown size={13} className={cn('transition-transform', aberta && 'rotate-180')} />
      </button>
      <div className={cn('flex flex-col gap-3', !aberta && 'max-lg:hidden')}>{children}</div>
    </div>
  );
}
