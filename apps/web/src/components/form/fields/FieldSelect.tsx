import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';

export type OpcaoSelect = {
  valor: string;
  label: string;
};

type Props = {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  opcoes: OpcaoSelect[];
  erro?: string;
  placeholder?: string;
  obrigatorio?: boolean;
  disabled?: boolean;
  helpText?: string;
  className?: string;
};

export function FieldSelect({
  label,
  value,
  onChange,
  opcoes,
  erro,
  placeholder = 'Selecione...',
  obrigatorio,
  disabled,
  helpText,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          className={cn(
            'w-full appearance-none rounded border bg-card px-3 py-2 pr-8 text-sm text-text',
            'outline-none transition-colors',
            'focus:border-accent focus:ring-2 focus:ring-accent/20',
            erro
              ? 'border-d focus:border-d focus:ring-d/20'
              : 'border-border',
            disabled && 'cursor-not-allowed bg-subcard opacity-60',
            !value && 'text-text-ter',
          )}
        >
          <option value="" disabled hidden>
            {placeholder}
          </option>
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor} className="text-text">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-text-ter"
        />
      </div>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && <span className="text-[0.6875rem] text-text-ter">{helpText}</span>}
    </div>
  );
}