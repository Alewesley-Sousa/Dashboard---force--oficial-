import { cn } from '@/lib/utils';
import type { KpiCard as KpiCardData } from '@/features/dashboard/api';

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
        'min-w-0 rounded-lg border border-border bg-card p-3 shadow-sm @3xl:p-4',
        'flex min-h-[4.75rem] flex-col gap-0.5 @3xl:min-h-[5.75rem] @3xl:gap-1',
        'transition-opacity duration-200',
        neutro && 'opacity-60',
      )}
    >
      <span className="truncate text-[0.625rem] font-semibold uppercase tracking-[0.04em] text-text-sec @3xl:text-[0.6875rem] @3xl:tracking-[0.06em]">
        {titulo}
      </span>

      {carregando ? (
        <>
          <span className="h-6 w-12 animate-pulse @3xl:h-8 @3xl:w-16 rounded bg-hover" />
          <span className="h-3 w-24 animate-pulse rounded bg-hover" />
        </>
      ) : (
        <>
          <span className="text-[1.375rem] font-bold leading-none @3xl:text-[1.625rem] tracking-tight text-text">
            {dado?.valor ?? '—'}
          </span>
          <span
            className={cn(
              'truncate text-[0.625rem] text-text-ter @3xl:text-[0.6875rem]',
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