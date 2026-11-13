import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value: boolean;
  onChange: (valor: boolean) => void;
  erro?: string;
  disabled?: boolean;
  helpText?: string;
  className?: string;
};

export function FieldCheckbox({
  label,
  value,
  onChange,
  erro,
  disabled,
  helpText,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label
        className={cn(
          'flex cursor-pointer items-center gap-2 rounded border bg-card px-3 py-2 text-sm text-text',
          'transition-colors hover:bg-hover',
          erro ? 'border-d' : 'border-border',
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="h-4 w-4 cursor-pointer accent-[var(--color-accent)]"
        />
        <span>{label}</span>
      </label>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && <span className="text-[0.6875rem] text-text-ter">{helpText}</span>}
    </div>
  );
}