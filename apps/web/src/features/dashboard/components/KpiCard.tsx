import { cn } from '@/lib/utils';
import type { KpiCard as KpiCardData } from '@/lib/api/endpoints';

type Props = {
  titulo: string;
  dado: KpiCardData | undefined;
  carregando: boolean;
  variante?: 'padrao' | 'alerta';
};

export function KpiCard({ titulo, dado, carregando, variante = 'padrao' }: Props) {
  const neutro = variante === 'alerta' && dado?.valor === 0;

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card p-4 shadow-sm',
        'flex flex-col gap-1 min-h-[92px]',
        'transition-opacity duration-200',
        neutro && 'opacity-60',
      )}
    >
      <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
        {titulo}
      </span>

      {carregando ? (
        <>
          <span className="h-8 w-16 animate-pulse rounded bg-hover" />
          <span className="h-3 w-24 animate-pulse rounded bg-hover" />
        </>
      ) : (
        <>
          <span className="text-[1.625rem] font-bold leading-none tracking-tight text-text">
            {dado?.valor ?? '—'}
          </span>
          <span
            className={cn(
              'text-[0.6875rem] text-text-ter',
              dado?.contextoAtivo && 'text-accent font-medium',
            )}
          >
            {dado?.contexto ?? '—'}
          </span>
        </>
      )}
    </div>
  );
}