import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

type Classe = 'A' | 'B' | 'C' | 'D' | 'ND';

type Props = {
  label: string;
  value: Classe;
  onChange: (valor: Classe) => void;
  erro?: string;
  obrigatorio?: boolean;
  helpText?: string;
  className?: string;
};

type Opcao = {
  valor: Classe;
  label: string;
  descricaoCurta: string;
  cor: string;
  textoEscuro: boolean;
};

const OPCOES: Opcao[] = [
  { valor: 'A', label: 'A', descricaoCurta: 'Apto', cor: '#2FBF71', textoEscuro: true },
  { valor: 'B', label: 'B', descricaoCurta: 'Pendências', cor: '#E0C341', textoEscuro: true },
  { valor: 'C', label: 'C', descricaoCurta: 'Crítico', cor: '#E08A3C', textoEscuro: true },
  { valor: 'D', label: 'D', descricaoCurta: 'Inapto', cor: '#D94A4A', textoEscuro: false },
  { valor: 'ND', label: 'N/D', descricaoCurta: 'Sem classe', cor: '#B0B7C3', textoEscuro: false },
];

export function FieldClassSelector({
  label,
  value,
  onChange,
  erro,
  obrigatorio,
  helpText,
  className,
}: Props) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <div className="grid grid-cols-5 gap-2">
        {OPCOES.map((opt) => {
          const selecionada = value === opt.valor;
          return (
            <button
              key={opt.valor}
              type="button"
              onClick={() => onChange(opt.valor)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-1 py-2.5',
                'transition-all duration-150',
                'hover:-translate-y-0.5 active:scale-95',
              )}
              style={{
                borderColor: selecionada ? opt.cor : 'var(--color-border)',
                backgroundColor: selecionada ? opt.cor : 'var(--color-card)',
                color: selecionada
                  ? opt.textoEscuro
                    ? '#0A0C12'
                    : '#FFFFFF'
                  : opt.cor,
                boxShadow: selecionada
                  ? `0 4px 14px ${opt.cor}50`
                  : undefined,
                transform: selecionada ? 'scale(1.03)' : undefined,
              }}
              onMouseEnter={(e) => {
                if (selecionada) return;
                e.currentTarget.style.borderColor = opt.cor;
                e.currentTarget.style.backgroundColor = `${opt.cor}10`;
              }}
              onMouseLeave={(e) => {
                if (selecionada) return;
                e.currentTarget.style.borderColor = 'var(--color-border)';
                e.currentTarget.style.backgroundColor = 'var(--color-card)';
              }}
              aria-pressed={selecionada}
              title={`Classe ${opt.label} — ${opt.descricaoCurta}`}
            >
              <span className="text-lg font-bold leading-none">{opt.label}</span>
              <span className="text-[0.53125rem] font-semibold uppercase tracking-wider opacity-80">
                {opt.descricaoCurta}
              </span>
              {selecionada && (
                <Check
                  size={10}
                  strokeWidth={3}
                  className="absolute right-1 top-1"
                />
              )}
            </button>
          );
        })}
      </div>

      {erro && (
        <span className="text-[0.6875rem] font-medium text-d">{erro}</span>
      )}
      {!erro && helpText && (
        <span className="text-[0.6875rem] text-text-ter">{helpText}</span>
      )}
    </div>
  );
}