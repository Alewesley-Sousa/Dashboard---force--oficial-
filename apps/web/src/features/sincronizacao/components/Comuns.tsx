import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROTULO_ENTIDADE_SYNC, type EntidadeSync } from '@force/shared';
import { cn } from '@/lib/utils';
import { hrefDe } from '../lib';

export function Codigo({ entidade, codigo }: { entidade: EntidadeSync; codigo: string }) {
  const href = hrefDe(entidade);
  const cls = 'font-mono text-[0.78125rem] font-semibold';
  return href ? (
    <Link to={href} className={cn(cls, 'text-accent hover:underline')} title={`Abrir ${ROTULO_ENTIDADE_SYNC[entidade]}s`}>
      {codigo}
    </Link>
  ) : (
    <span className={cn(cls, 'text-text')}>{codigo}</span>
  );
}

export function EtiquetaEntidade({ entidade }: { entidade: EntidadeSync }) {
  return (
    <span className="rounded bg-bg px-1.5 py-0.5 text-[0.625rem] font-medium uppercase tracking-wide text-text-sec">
      {ROTULO_ENTIDADE_SYNC[entidade]}
    </span>
  );
}

export function Vazio({ icone, titulo, texto }: { icone: ReactNode; titulo: string; texto: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">{icone}</div>
      <p className="text-[0.8125rem] font-semibold text-text">{titulo}</p>
      <p className="max-w-sm text-[0.75rem] text-text-sec">{texto}</p>
    </div>
  );
}

export function Esqueleto({ linhas = 3 }: { linhas?: number }) {
  return (
    <div className="space-y-2 p-4" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="h-11 animate-pulse rounded-lg bg-bg" />
      ))}
    </div>
  );
}

type Opcao<T extends string> = { id: T; label: string; total: number };

/** Filtro em "chips" com contagem; esconde quem tem zero, menos o selecionado. */
export function FiltroChips<T extends string>({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: Array<Opcao<T>>;
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por tipo">
      {opcoes
        .filter((o) => o.total > 0 || o.id === valor)
        .map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={valor === o.id}
            onClick={() => onChange(o.id)}
            className={cn(
              'rounded-full border px-2.5 py-1 text-[0.6875rem] font-medium transition',
              valor === o.id
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-border text-text-sec hover:border-accent/50 hover:text-text',
            )}
          >
            {o.label} <span className="ml-0.5 opacity-70">{o.total}</span>
          </button>
        ))}
    </div>
  );
}

export function CampoFiltro({
  valor,
  onChange,
  placeholder,
}: {
  valor: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <input
      type="search"
      value={valor}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-8 w-full rounded-lg border border-border bg-bg px-3 text-[0.75rem] text-text placeholder:text-text-sec focus:border-accent focus:outline-none sm:w-60"
    />
  );
}
