import { ChevronRight, ListChecks } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ============================================================
   TICKET INTERNO
   ============================================================ */

export function TicketInterno({
  icone: Icone,
  titulo,
  subtitulo,
  contagem,
  onClick,
  cor,
  carregando,
}: {
  icone: typeof ListChecks;
  titulo: string;
  subtitulo: string;
  contagem: number | null;
  onClick: () => void;
  cor: 'azul' | 'ciano';
  carregando: boolean;
}) {
  const paleta = {
    azul: {
      iconeBg: 'bg-accent/12',
      iconeCor: 'text-accent',
      badgeBg: 'bg-accent/15',
      badgeCor: 'text-accent',
      borda: 'border-accent/25 hover:border-accent',
      barra: 'bg-accent',
    },
    ciano: {
      iconeBg: 'bg-[#04B2D9]/12',
      iconeCor: 'text-[#04B2D9]',
      badgeBg: 'bg-[#04B2D9]/15',
      badgeCor: 'text-[#04B2D9]',
      borda: 'border-[#04B2D9]/25 hover:border-[#04B2D9]',
      barra: 'bg-[#04B2D9]',
    },
  }[cor];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex w-full items-center gap-2.5 overflow-hidden rounded-lg border bg-card px-3 py-2.5 text-left',
        'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md',
        paleta.borda,
      )}
    >
      <span
        className={cn(
          'absolute left-0 top-0 h-full w-0.5 opacity-50 transition-opacity group-hover:opacity-100',
          paleta.barra,
        )}
      />
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-transform group-hover:scale-110',
          paleta.iconeBg,
          paleta.iconeCor,
        )}
      >
        <Icone size={16} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[0.75rem] font-semibold text-text">{titulo}</span>
          {carregando ? (
            <span className="h-3 w-6 shrink-0 animate-pulse rounded-full bg-hover" />
          ) : contagem !== null ? (
            <span
              className={cn(
                'shrink-0 rounded-full px-1.5 text-[0.5625rem] font-bold',
                paleta.badgeBg,
                paleta.badgeCor,
              )}
            >
              {contagem}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[0.625rem] text-text-ter">{subtitulo}</span>
      </span>
      <ChevronRight
        size={12}
        className={cn('shrink-0 transition-all group-hover:translate-x-0.5', paleta.iconeCor)}
      />
    </button>
  );
}

/* ============================================================
   SKELETON
   ============================================================ */

export function SkeletonDetalhes() {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-hover" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-48 animate-pulse rounded-lg bg-hover" />
        <div className="h-48 animate-pulse rounded-lg bg-hover" />
      </div>
    </div>
  );
}
