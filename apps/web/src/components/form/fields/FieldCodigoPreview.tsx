import { Loader2, Hash } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  codigo: string | undefined;
  carregando?: boolean;
  erro?: string;
  helpText?: string;
  className?: string;
};

export function FieldCodigoPreview({
  label,
  codigo,
  carregando,
  erro,
  helpText,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
      </label>

      <div
        className={cn(
          'flex items-center gap-2 rounded border bg-subcard px-3 py-2',
          erro ? 'border-d' : 'border-border',
        )}
      >
        <Hash
          size={14}
          className={cn(
            'shrink-0',
            carregando ? 'text-text-ter' : 'text-accent',
          )}
        />
        <span
          className={cn(
            'flex-1 font-mono text-base font-bold tracking-wider',
            carregando ? 'text-text-ter' : 'text-accent',
          )}
        >
          {carregando ? '...' : codigo ?? '—'}
        </span>
        {carregando && (
          <Loader2 size={14} className="animate-spin text-text-ter" />
        )}
        {!carregando && codigo && (
          <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[0.59375rem] font-bold uppercase tracking-wider text-accent">
            Auto
          </span>
        )}
      </div>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && (
        <span className="text-[0.6875rem] text-text-ter">{helpText}</span>
      )}
    </div>
  );
}