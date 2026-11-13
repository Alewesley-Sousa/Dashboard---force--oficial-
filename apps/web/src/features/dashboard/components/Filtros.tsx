import { useEffect, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { useFilterStore, type Classe } from '@/stores/filter-store';
import { cn } from '@/lib/utils';

const CONTRATOS = [
  'SPS', 'BNB', 'DSEI/SESAI', 'GMF', 'SEPOG', 'SESEC',
  'SEDUC', 'SSPDS', 'SEEDUC/RJ', 'OSWALDO SAMYR',
];

const CLASSES_CHIPS: Array<{ valor: 'todas' | Classe; label: string; cor: string }> = [
  { valor: 'todas', label: 'Todas', cor: 'accent' },
  { valor: 'A', label: 'A', cor: 'a' },
  { valor: 'B', label: 'B', cor: 'b' },
  { valor: 'C', label: 'C', cor: 'c' },
  { valor: 'D', label: 'D', cor: 'd' },
  { valor: 'ND', label: 'N/D', cor: 'nd' },
];

export function Filtros() {
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const setContrato = useFilterStore((s) => s.setContrato);
  const setClasse = useFilterStore((s) => s.setClasse);
  const limpar = useFilterStore((s) => s.limpar);

  const [menuAberto, setMenuAberto] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setMenuAberto(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const filtroAtivo = contrato !== 'todos' || classe !== 'todas';

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card px-4 py-3 shadow-sm">
        {/* Contrato */}
        <div className="flex items-center gap-2">
          <label className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            Contrato
          </label>
          <div ref={wrapperRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              className={cn(
                'flex min-w-[120px] items-center justify-between gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 text-xs font-medium text-text transition hover:border-accent hover:bg-accent-soft',
                menuAberto && 'border-accent bg-accent-soft',
              )}
            >
              <span className="font-semibold">
                {contrato === 'todos' ? 'Todos' : contrato}
              </span>
              <ChevronDown size={12} className={cn('text-text-ter transition-transform', menuAberto && 'rotate-180')} />
            </button>

            {menuAberto && (
              <div className="absolute left-0 top-[calc(100%+6px)] z-50 max-h-[280px] min-w-[160px] overflow-y-auto rounded border border-border bg-card p-1 shadow-md">
                <button
                  type="button"
                  onClick={() => { setContrato('todos'); setMenuAberto(false); }}
                  className={cn(
                    'block w-full rounded-sm px-2.5 py-1.5 text-left text-xs transition',
                    contrato === 'todos' ? 'bg-accent font-semibold text-white' : 'text-text-sec hover:bg-hover hover:text-text',
                  )}
                >
                  Todos
                </button>
                {CONTRATOS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => { setContrato(c); setMenuAberto(false); }}
                    className={cn(
                      'block w-full rounded-sm px-2.5 py-1.5 text-left text-xs transition',
                      contrato === c ? 'bg-accent font-semibold text-white' : 'text-text-sec hover:bg-hover hover:text-text',
                    )}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Classe (chips) */}
        <div className="flex items-center gap-2">
          <label className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            Classe
          </label>
          <div className="flex flex-wrap gap-1">
            {CLASSES_CHIPS.map((c) => {
              const ativa = classe === c.valor;
              return (
                <button
                  key={c.valor}
                  type="button"
                  onClick={() => setClasse(c.valor)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-[0.6875rem] font-semibold transition',
                    ativa
                      ? c.valor === 'todas'
                        ? 'border-accent bg-accent text-white shadow-[0_2px_8px_rgba(4,75,217,0.25)]'
                        : `border-transparent text-white shadow-md` +
                          ` bg-${c.cor}` +
                          (c.valor === 'D' ? '' : c.valor === 'ND' ? '' : ' text-[#0A0C12]')
                      : 'border-border bg-subcard text-text-sec hover:bg-hover hover:text-text',
                  )}
                  style={
                    ativa && c.valor !== 'todas'
                      ? { backgroundColor: `var(--color-${c.cor})` }
                      : undefined
                  }
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Status + limpar */}
        <div className="flex w-full flex-wrap items-center gap-3 border-t border-border-sub pt-3 sm:ml-auto sm:w-auto sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
          <span className="text-[0.6875rem] text-text-sec">
            Mostrando{' '}
            <strong className="text-text">
              {contrato === 'todos' ? 'todos os contratos' : contrato}
            </strong>
            {' · '}
            <strong className="text-text">
              {classe === 'todas' ? 'todas as classes' : `classe ${classe === 'ND' ? 'N/D' : classe}`}
            </strong>
          </span>
          {filtroAtivo && (
            <button
              type="button"
              onClick={limpar}
              className="flex items-center gap-1 rounded border border-border px-2.5 py-1 text-[0.65625rem] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white"
            >
              <X size={12} />
              Limpar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}