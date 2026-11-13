import { useRotulosTabela } from '@/hooks/useRotulosTabela';
import { Pencil, Trash2 } from 'lucide-react';
import type { PneuResponse } from '../hooks/usePneusMutations';

type Props = {
  pneus: PneuResponse[];
  carregando: boolean;
  onEditar: (p: PneuResponse) => void;
  onExcluir: (p: PneuResponse) => void;
};

export function PneusTable({ pneus, carregando, onEditar, onExcluir }: Props) {
  const tabelaRef = useRotulosTabela();
  if (carregando && pneus.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Carregando pneus...
      </div>
    );
  }

  if (pneus.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Nenhum pneu encontrado. Clique em{' '}
        <strong className="text-text">Novo pneu</strong> para começar.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="w-full overflow-x-auto">
        <table ref={tabelaRef} className="tabela-cartoes w-full min-w-[1000px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Código
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Ativo pai
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Eixo / Lado
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Marca / Medida
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                DOT
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Sulco
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Instalação
              </th>
              <th className="whitespace-nowrap px-3 py-2.5 text-right text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {pneus.map((p) => (
              <tr
                key={p.id}
                className="border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5"
              >
                <td className="px-3 py-2.5 font-semibold text-text">{p.codigo}</td>
                <td className="px-3 py-2.5 font-medium text-accent">
                  {p.ativo_pai_codigo ?? '—'}
                </td>
                <td className="px-3 py-2.5 text-text">
                  {p.eixo ?? '—'}
                  {p.lado && (
                    <span className="ml-1 text-[0.625rem] text-text-ter">· {p.lado}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-text-sec">
                  {p.marca || p.medida ? (
                    <>
                      {p.marca ?? '—'}
                      {p.medida && ` · ${p.medida}`}
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-3 py-2.5 text-text-sec">{p.dot ?? '—'}</td>
                <td className="px-3 py-2.5 text-text-sec">
                  {p.sulco_atual ? `${p.sulco_atual} mm` : '—'}
                </td>
                <td className="px-3 py-2.5 text-text-sec">
                  {p.data_instalacao ?? '—'}
                  {p.km_instalacao != null && (
                    <div className="text-[0.625rem] text-text-ter">
                      {p.km_instalacao.toLocaleString('pt-BR')} km
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEditar(p)}
                      title="Editar"
                      aria-label={`Editar ${p.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExcluir(p)}
                      title="Excluir"
                      aria-label={`Excluir ${p.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}