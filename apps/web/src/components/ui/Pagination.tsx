import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
};

const TAMANHOS = [10, 20, 50, 100];

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: Props) {
  const totalPaginas = Math.max(1, Math.ceil(total / pageSize));
  const inicio = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const fim = Math.min(page * pageSize, total);

  const btnBase =
    'flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded border border-border bg-card text-text-sec transition hover:bg-hover hover:text-text disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-3 py-2.5">
      <div className="flex items-center gap-3">
        <span className="text-xs text-text-sec">
          Mostrando{' '}
          <strong className="text-text">{inicio}</strong>–
          <strong className="text-text">{fim}</strong> de{' '}
          <strong className="text-text">{total}</strong>
        </span>

        {onPageSizeChange && (
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded border border-border bg-subcard px-1.5 py-1 text-[0.6875rem] text-text outline-none focus:border-accent"
          >
            {TAMANHOS.map((t) => (
              <option key={t} value={t}>
                {t}/pág
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={page <= 1}
          className={btnBase}
          aria-label="Primeira página"
        >
          <ChevronsLeft size={14} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={btnBase}
          aria-label="Página anterior"
        >
          <ChevronLeft size={14} />
        </button>

        <span className={cn('px-2 text-xs text-text-sec')}>
          Página <strong className="text-text">{page}</strong> de{' '}
          <strong className="text-text">{totalPaginas}</strong>
        </span>

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPaginas}
          className={btnBase}
          aria-label="Próxima página"
        >
          <ChevronRight size={14} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPaginas)}
          disabled={page >= totalPaginas}
          className={btnBase}
          aria-label="Última página"
        >
          <ChevronsRight size={14} />
        </button>
      </div>
    </div>
  );
}