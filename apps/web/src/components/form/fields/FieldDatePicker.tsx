import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value: string; // YYYY-MM-DD
  onChange: (valor: string) => void;
  erro?: string;
  obrigatorio?: boolean;
  disabled?: boolean;
  placeholder?: string;
  helpText?: string;
  className?: string;
  /** Data máxima permitida (YYYY-MM-DD). Default: hoje. */
  maxDate?: string;
  /** Data mínima permitida (YYYY-MM-DD). Default: sem limite. */
  minDate?: string;
};

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MESES_CURTOS = [
  'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
  'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
];

/* ============================================================
   HELPERS DE DATA
   ============================================================ */

function paraISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dia}`;
}

function deISO(iso: string): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatarBR(iso: string): string {
  const d = deISO(iso);
  if (!d) return '';
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * Calcula a matriz de dias (6 semanas × 7 dias) do mês.
 * Inclui dias do mês anterior e do próximo para completar as linhas.
 */
function calcularMatriz(mesReferencia: Date): Array<{
  data: Date;
  iso: string;
  noMes: boolean;
}> {
  const ano = mesReferencia.getFullYear();
  const mes = mesReferencia.getMonth();

  const primeiroDia = new Date(ano, mes, 1);
  const inicioMatriz = new Date(primeiroDia);
  inicioMatriz.setDate(inicioMatriz.getDate() - primeiroDia.getDay());

  const resultado: Array<{ data: Date; iso: string; noMes: boolean }> = [];
  for (let i = 0; i < 42; i++) {
    const data = new Date(inicioMatriz);
    data.setDate(inicioMatriz.getDate() + i);
    resultado.push({
      data,
      iso: paraISO(data),
      noMes: data.getMonth() === mes && data.getFullYear() === ano,
    });
  }
  return resultado;
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function FieldDatePicker({
  label,
  value,
  onChange,
  erro,
  obrigatorio,
  disabled,
  placeholder = 'Selecione uma data',
  helpText,
  className,
  maxDate,
  minDate,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [modoNav, setModoNav] = useState<'dias' | 'meses' | 'anos'>('dias');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLButtonElement>(null);

  const hoje = useMemo(() => new Date(), []);
  const hojeISO = paraISO(hoje);

  const valorDate = deISO(value);
  const [mesReferencia, setMesReferencia] = useState<Date>(
    valorDate ?? hoje,
  );

  // Ao abrir, posiciona o mês de referência na data selecionada
  useEffect(() => {
    if (aberto) {
      setMesReferencia(valorDate ?? hoje);
      setModoNav('dias');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  // Fecha ao clicar fora
  useEffect(() => {
    if (!aberto) return;
    const onClickFora = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    };
    document.addEventListener('mousedown', onClickFora);
    return () => document.removeEventListener('mousedown', onClickFora);
  }, [aberto]);

  // ESC fecha
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false);
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto]);

  /* ---------- Navegação ---------- */

  function irParaMes(delta: number) {
    const novo = new Date(mesReferencia);
    novo.setMonth(novo.getMonth() + delta);
    setMesReferencia(novo);
  }

  function irParaAno(delta: number) {
    const novo = new Date(mesReferencia);
    novo.setFullYear(novo.getFullYear() + delta);
    setMesReferencia(novo);
  }

  function selecionarMes(mes: number) {
    const novo = new Date(mesReferencia);
    novo.setMonth(mes);
    setMesReferencia(novo);
    setModoNav('dias');
  }

  function selecionarAno(ano: number) {
    const novo = new Date(mesReferencia);
    novo.setFullYear(ano);
    setMesReferencia(novo);
    setModoNav('meses');
  }

  /* ---------- Seleção ---------- */

  function selecionarDia(dia: Date) {
    const iso = paraISO(dia);
    if (maxDate && iso > maxDate) return;
    if (minDate && iso < minDate) return;
    onChange(iso);
    setAberto(false);
  }

  function limpar() {
    onChange('');
    setAberto(false);
  }

  function irParaHoje() {
    const iso = paraISO(hoje);
    if (maxDate && iso > maxDate) return;
    if (minDate && iso < minDate) return;
    onChange(iso);
    setMesReferencia(hoje);
    setAberto(false);
  }

  /* ---------- Renderização ---------- */

  const matriz = useMemo(
    () => calcularMatriz(mesReferencia),
    [mesReferencia],
  );

  const anosDisponiveis = useMemo(() => {
    const base = mesReferencia.getFullYear();
    const lista: number[] = [];
    for (let i = base - 6; i <= base + 6; i++) lista.push(i);
    return lista;
  }, [mesReferencia]);

  const valorFormatado = value ? formatarBR(value) : '';

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <div ref={wrapperRef} className="relative">
        {/* Botão que parece input */}
        <button
          ref={inputRef}
          type="button"
          onClick={() => !disabled && setAberto((v) => !v)}
          disabled={disabled}
          className={cn(
            'flex w-full items-center gap-2 rounded border bg-card px-3 py-2 text-left text-sm',
            'transition-colors',
            'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20',
            erro ? 'border-d' : 'border-border',
            aberto && 'border-accent ring-2 ring-accent/20',
            disabled && 'cursor-not-allowed bg-subcard opacity-60',
          )}
        >
          <CalendarIcon
            size={14}
            className={cn(
              'shrink-0',
              value ? 'text-accent' : 'text-text-ter',
            )}
          />
          <span
            className={cn(
              'flex-1 truncate',
              valorFormatado ? 'font-medium text-text' : 'text-text-ter',
            )}
          >
            {valorFormatado || placeholder}
          </span>
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                limpar();
              }}
              className="text-text-ter transition hover:text-d"
              title="Limpar data"
              aria-label="Limpar data"
            >
              ×
            </button>
          )}
        </button>

        {/* Popup */}
        {aberto && !disabled && (
          <div
            className="absolute left-0 top-[calc(100%+6px)] z-[400] w-[300px] rounded-xl border border-border bg-card shadow-2xl"
            style={{ animation: 'force-popup-in 150ms ease-out' }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-1 border-b border-border-sub px-3 py-2">
              <button
                type="button"
                onClick={() => irParaAno(-1)}
                className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
                title="Ano anterior"
              >
                <ChevronsLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => irParaMes(-1)}
                className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
                title="Mês anterior"
              >
                <ChevronLeft size={13} />
              </button>

              <div className="flex flex-1 items-center justify-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setModoNav((m) => (m === 'meses' ? 'dias' : 'meses'))
                  }
                  className={cn(
                    'rounded px-2 py-0.5 text-[0.75rem] font-bold transition',
                    modoNav === 'meses'
                      ? 'bg-accent text-white'
                      : 'text-text hover:bg-hover',
                  )}
                >
                  {MESES[mesReferencia.getMonth()]}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setModoNav((m) => (m === 'anos' ? 'dias' : 'anos'))
                  }
                  className={cn(
                    'rounded px-2 py-0.5 text-[0.75rem] font-bold transition',
                    modoNav === 'anos'
                      ? 'bg-accent text-white'
                      : 'text-text hover:bg-hover',
                  )}
                >
                  {mesReferencia.getFullYear()}
                </button>
              </div>

              <button
                type="button"
                onClick={() => irParaMes(1)}
                className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
                title="Próximo mês"
              >
                <ChevronRight size={13} />
              </button>
              <button
                type="button"
                onClick={() => irParaAno(1)}
                className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
                title="Próximo ano"
              >
                <ChevronsRight size={13} />
              </button>
            </div>

            {/* Corpo */}
            <div className="p-3">
              {/* Modo dias */}
              {modoNav === 'dias' && (
                <>
                  {/* Dias da semana */}
                  <div className="mb-1 grid grid-cols-7 gap-0.5">
                    {DIAS_SEMANA.map((d) => (
                      <div
                        key={d}
                        className="py-1 text-center text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter"
                      >
                        {d}
                      </div>
                    ))}
                  </div>

                  {/* Grid de dias */}
                  <div className="grid grid-cols-7 gap-0.5">
                    {matriz.map(({ data, iso, noMes }) => {
                      const ehHoje = iso === hojeISO;
                      const ehSelecionado = iso === value;
                      const foraDoRange =
                        (maxDate && iso > maxDate) ||
                        (minDate && iso < minDate);

                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => selecionarDia(data)}
                          disabled={!!foraDoRange}
                          className={cn(
                            'relative flex h-8 w-8 items-center justify-center rounded-md text-[0.6875rem] font-medium transition',
                            !noMes && 'opacity-40',
                            ehSelecionado
                              ? 'bg-accent text-white shadow-md'
                              : ehHoje
                                ? 'bg-accent/10 font-bold text-accent ring-1 ring-accent/40'
                                : foraDoRange
                                  ? 'cursor-not-allowed text-text-ter opacity-30'
                                  : 'text-text hover:bg-hover',
                          )}
                        >
                          {data.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Modo meses */}
              {modoNav === 'meses' && (
                <div className="grid grid-cols-3 gap-1">
                  {MESES_CURTOS.map((m, i) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => selecionarMes(i)}
                      className={cn(
                        'rounded-md py-2 text-[0.75rem] font-semibold transition',
                        i === mesReferencia.getMonth()
                          ? 'bg-accent text-white'
                          : 'text-text hover:bg-hover',
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}

              {/* Modo anos */}
              {modoNav === 'anos' && (
                <div className="grid grid-cols-3 gap-1">
                  {anosDisponiveis.map((ano) => (
                    <button
                      key={ano}
                      type="button"
                      onClick={() => selecionarAno(ano)}
                      className={cn(
                        'rounded-md py-2 text-[0.75rem] font-semibold transition',
                        ano === mesReferencia.getFullYear()
                          ? 'bg-accent text-white'
                          : ano === hoje.getFullYear()
                            ? 'bg-accent/10 text-accent ring-1 ring-accent/30'
                            : 'text-text hover:bg-hover',
                      )}
                    >
                      {ano}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border-sub bg-subcard px-3 py-1.5">
              <button
                type="button"
                onClick={irParaHoje}
                className="text-[0.65625rem] font-semibold text-accent transition hover:underline"
              >
                Hoje
              </button>
              <span className="text-[0.59375rem] text-text-ter">
                {value ? `Selecionado: ${valorFormatado}` : 'Nenhuma data'}
              </span>
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="rounded px-2 py-0.5 text-[0.65625rem] font-semibold text-text-sec transition hover:bg-hover"
              >
                Fechar
              </button>
            </div>
          </div>
        )}
      </div>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && (
        <span className="text-[0.6875rem] text-text-ter">{helpText}</span>
      )}

      {/* Keyframes (injetados uma vez) */}
      <style>{`
        @keyframes force-popup-in {
          0% { opacity: 0; transform: translateY(-4px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}