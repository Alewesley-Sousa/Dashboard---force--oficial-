import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

type Props = {
  icone: LucideIcon;
  titulo: string;
  descricao?: string;
  cor?: 'accent' | 'ciano' | 'amarelo' | 'verde';
  children: ReactNode;
};

const PALETA = {
  accent: { bg: 'bg-accent/10', cor: 'text-accent', borda: 'border-accent/25' },
  ciano: { bg: 'bg-[#04B2D9]/10', cor: 'text-[#04B2D9]', borda: 'border-[#04B2D9]/25' },
  amarelo: { bg: 'bg-c/10', cor: 'text-[#8F6D2E]', borda: 'border-c/25' },
  verde: { bg: 'bg-a/10', cor: 'text-[#376F51]', borda: 'border-a/25' },
};

export function ConfigCard({
  icone: Icone,
  titulo,
  descricao,
  cor = 'accent',
  children,
}: Props) {
  const paleta = PALETA[cor];

  return (
    <div
      className={cn(
        'rounded-xl border bg-card p-4 shadow-sm transition hover:shadow-md',
        paleta.borda,
      )}
    >
      <div className="mb-3 flex items-start gap-2.5">
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            paleta.bg,
            paleta.cor,
          )}
        >
          <Icone size={16} />
        </div>
        <div className="min-w-0">
          <h3 className="text-[0.8125rem] font-bold text-text">{titulo}</h3>
          {descricao && (
            <p className="mt-0.5 text-[0.65625rem] leading-snug text-text-ter">
              {descricao}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}