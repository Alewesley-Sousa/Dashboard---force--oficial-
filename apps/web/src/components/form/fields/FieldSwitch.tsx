import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value: boolean;
  onChange: (valor: boolean) => void;
  erro?: string;
  disabled?: boolean;
  helpText?: string;
  /** Texto exibido quando true. Default: "Ativo" */
  labelLigado?: string;
  /** Texto exibido quando false. Default: "Inativo" */
  labelDesligado?: string;
  /** Descrição exibida quando true */
  descricaoLigado?: string;
  /** Descrição exibida quando false */
  descricaoDesligado?: string;
  className?: string;
};

export function FieldSwitch({
  label,
  value,
  onChange,
  erro,
  disabled,
  helpText,
  labelLigado = 'Ativo',
  labelDesligado = 'Inativo',
  descricaoLigado,
  descricaoDesligado,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
      </label>

      <button
        type="button"
        role="switch"
        aria-checked={value}
        disabled={disabled}
        onClick={() => onChange(!value)}
        className={cn(
          'group flex w-full items-center gap-3 rounded-lg border-2 p-3 text-left',
          'transition-all duration-150 active:scale-[0.99]',
          value
            ? 'border-a/40 bg-[linear-gradient(135deg,rgba(47,191,113,0.10),rgba(47,191,113,0.02))] hover:border-a/60'
            : 'border-d/40 bg-[linear-gradient(135deg,rgba(217,74,74,0.10),rgba(217,74,74,0.02))] hover:border-d/60',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        {/* Track + thumb */}
        <div
          className={cn(
            'relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200',
            value ? 'bg-a' : 'bg-d/70',
          )}
        >
          <div
            className={cn(
              'absolute top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md',
              'transition-all duration-200 ease-out',
              value ? 'left-[22px]' : 'left-0.5',
            )}
          >
            {value ? (
              <Check size={12} strokeWidth={3.5} className="text-[#2FA861]" />
            ) : (
              <X size={12} strokeWidth={3.5} className="text-[#D45555]" />
            )}
          </div>
        </div>

        {/* Texto */}
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'text-[0.8125rem] font-bold transition-colors',
              value ? 'text-[#2FA861]' : 'text-[#D45555]',
            )}
          >
            {value ? labelLigado : labelDesligado}
          </div>
          {(value ? descricaoLigado : descricaoDesligado) && (
            <div className="mt-0.5 text-[0.6875rem] leading-snug text-text-sec">
              {value ? descricaoLigado : descricaoDesligado}
            </div>
          )}
        </div>

        {/* Badge */}
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-0.5 text-[0.59375rem] font-bold uppercase tracking-wider',
            value ? 'bg-a/20 text-[#2FA861]' : 'bg-d/20 text-[#D45555]',
          )}
        >
          {value ? 'On' : 'Off'}
        </span>
      </button>

      {erro && (
        <span className="text-[0.6875rem] font-medium text-d">{erro}</span>
      )}
      {!erro && helpText && (
        <span className="text-[0.6875rem] text-text-ter">{helpText}</span>
      )}
    </div>
  );
}