import { cn } from '@/lib/utils';
import type { HTMLInputTypeAttribute } from 'react';

type Props = {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  erro?: string;
  placeholder?: string;
  obrigatorio?: boolean;
  disabled?: boolean;
  type?: HTMLInputTypeAttribute;
  helpText?: string;
  className?: string;
};

export function FieldText({
  label,
  value,
  onChange,
  erro,
  placeholder,
  obrigatorio,
  disabled,
  type = 'text',
  helpText,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          'w-full rounded border bg-card px-3 py-2 text-sm text-text placeholder:text-text-ter',
          'outline-none transition-colors',
          'focus:border-accent focus:ring-2 focus:ring-accent/20',
          erro
            ? 'border-d focus:border-d focus:ring-d/20'
            : 'border-border',
          disabled && 'cursor-not-allowed bg-subcard opacity-60',
        )}
      />

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && <span className="text-[0.6875rem] text-text-ter">{helpText}</span>}
    </div>
  );
}