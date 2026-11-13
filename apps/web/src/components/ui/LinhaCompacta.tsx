import type { ReactNode } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

/** Lista compacta para telas pequenas (use junto de `hidden md:block` na tabela). */
export function ListaCompacta({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-border-sub overflow-hidden rounded-lg border border-border bg-card shadow-sm md:hidden">
      {children}
    </ul>
  );
}

type Props = {
  /** Linha de destaque (ex.: código + placa). */
  topo: ReactNode;
  /** Linha discreta (ex.: classe, status, detalhes). */
  base: ReactNode;
  /** Toque no corpo da linha. */
  onAbrir: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  /** Rótulo de acessibilidade, ex.: "VP0001". */
  nome: string;
};

/** Linha de ~3,5rem: corpo clicável + editar/excluir com 40px de toque. */
export function LinhaCompacta({ topo, base, onAbrir, onEditar, onExcluir, nome }: Props) {
  return (
    <li className="flex items-center gap-1 py-1 pl-3 pr-1">
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`Abrir ${nome}`}
        className="flex min-w-0 flex-1 flex-col gap-1 py-1.5 text-left"
      >
        <span className="flex min-w-0 items-baseline gap-2">{topo}</span>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.6875rem] text-text-ter">{base}</span>
      </button>
      <button
        type="button"
        onClick={onEditar}
        aria-label={`Editar ${nome}`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-text-sec transition active:bg-accent-soft hover:text-accent"
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        onClick={onExcluir}
        aria-label={`Excluir ${nome}`}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-text-sec transition active:bg-d/15 hover:text-d"
      >
        <Trash2 size={15} />
      </button>
    </li>
  );
}
