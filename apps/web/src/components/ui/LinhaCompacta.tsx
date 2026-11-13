import type { ReactNode } from 'react';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { MenuAcoes, type AcaoMenu } from './MenuAcoes';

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
  /** Texto da ação do corpo no menu; `null` omite (quando "abrir" e "editar" são a mesma coisa). */
  rotuloAbrir?: string | null;
};

/** Linha de ~3,5rem: corpo clicável + menu "⋮" (44px) com as ações. */
export function LinhaCompacta({ topo, base, onAbrir, onEditar, onExcluir, nome, rotuloAbrir = 'Ver detalhes' }: Props) {
  const acoes: AcaoMenu[] = [
    ...(rotuloAbrir ? [{ rotulo: rotuloAbrir, icone: <Eye size={16} />, onSelecionar: onAbrir }] : []),
    { rotulo: 'Editar', icone: <Pencil size={16} />, onSelecionar: onEditar },
    { rotulo: 'Excluir', icone: <Trash2 size={16} />, onSelecionar: onExcluir, perigo: true },
  ];

  return (
    <li className="flex items-center gap-1 py-1 pl-3 pr-0.5">
      <button
        type="button"
        onClick={onAbrir}
        aria-label={`Abrir ${nome}`}
        className="flex min-w-0 flex-1 flex-col gap-1 py-1.5 text-left"
      >
        <span className="flex min-w-0 items-baseline gap-2">{topo}</span>
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.6875rem] text-text-ter">{base}</span>
      </button>
      <MenuAcoes titulo={nome} acoes={acoes} />
    </li>
  );
}
