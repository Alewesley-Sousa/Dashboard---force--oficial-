import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value: number | null | undefined;
  onChange: (valor: number | null) => void;
  erro?: string;
  placeholder?: string;
  obrigatorio?: boolean;
  disabled?: boolean;
  min?: number;
  max?: number;
  helpText?: string;
  className?: string;
};

export function FieldNumber({
  label,
  value,
  onChange,
  erro,
  placeholder,
  obrigatorio,
  disabled,
  min,
  max,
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
        type="number"
        value={value ?? ''}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v === '' ? null : Number(v));
        }}
        placeholder={placeholder}
        disabled={disabled}
        min={min}
        max={max}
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