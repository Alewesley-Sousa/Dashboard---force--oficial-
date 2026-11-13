import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export type OpcaoToggle<T extends string> = {
  valor: T;
  label: string;
  descricao?: string;
  icone?: ReactNode;
};

type Props<T extends string> = {
  label: string;
  value: T;
  onChange: (valor: T) => void;
  opcoes: OpcaoToggle<T>[];
  erro?: string;
  obrigatorio?: boolean;
  helpText?: string;
  className?: string;
  colunas?: 2 | 3;
};

export function FieldToggleGroup<T extends string>({
  label,
  value,
  onChange,
  opcoes,
  erro,
  obrigatorio,
  helpText,
  className,
  colunas = 2,
}: Props<T>) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <div
        className={cn(
          'grid gap-2',
          colunas === 2 ? 'grid-cols-2' : 'grid-cols-3',
        )}
      >
        {opcoes.map((op) => {
          const ativa = value === op.valor;
          return (
            <button
              key={op.valor}
              type="button"
              onClick={() => onChange(op.valor)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-lg border-2 p-3 text-left transition-all',
                'hover:-translate-y-0.5 active:scale-[0.98]',
                ativa
                  ? 'border-accent bg-accent-soft shadow-[0_4px_14px_rgba(4,75,217,0.15)]'
                  : 'border-border bg-card hover:border-accent/50',
              )}
              aria-pressed={ativa}
            >
              <div className="flex w-full items-center gap-2">
                {op.icone && (
                  <span
                    className={cn(
                      'flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors',
                      ativa
                        ? 'bg-accent text-white'
                        : 'bg-subcard text-text-sec',
                    )}
                  >
                    {op.icone}
                  </span>
                )}
                <span
                  className={cn(
                    'text-[0.8125rem] font-bold',
                    ativa ? 'text-accent' : 'text-text',
                  )}
                >
                  {op.label}
                </span>
              </div>
              {op.descricao && (
                <span
                  className={cn(
                    'text-[0.65625rem] leading-snug',
                    ativa ? 'text-accent/80' : 'text-text-ter',
                  )}
                >
                  {op.descricao}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && (
        <span className="text-[0.6875rem] text-text-ter">{helpText}</span>
      )}
    </div>
  );
}