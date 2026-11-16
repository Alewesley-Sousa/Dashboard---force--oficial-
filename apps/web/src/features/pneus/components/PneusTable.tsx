import { LinhaCompacta, ListaCompacta } from '@/components/ui/LinhaCompacta';
import { Pencil, Trash2 } from 'lucide-react';
import type { PneuResponse } from '../hooks/usePneusMutations';
import { Th } from '@/components/ui/Th';
import { BotaoIcone } from '@/components/ui/BotaoIcone';

type Props = {
  pneus: PneuResponse[];
  carregando: boolean;
  onEditar: (p: PneuResponse) => void;
  onExcluir: (p: PneuResponse) => void;
};

export function PneusTable({ pneus, carregando, onEditar, onExcluir }: Props) {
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
    <>
    <ListaCompacta>
      {pneus.map((p) => (
        <LinhaCompacta
          key={p.id}
          nome={p.codigo}
          rotuloAbrir={null}
          onAbrir={() => onEditar(p)}
          onEditar={() => onEditar(p)}
          onExcluir={() => onExcluir(p)}
          topo={
            <>
              <span className="text-[0.8125rem] font-bold text-text">{p.codigo}</span>
              <span className="min-w-0 truncate text-[0.75rem] font-medium text-accent">
                {p.ativo_pai_codigo ?? 'Em estoque'}
              </span>
            </>
          }
          base={
            <>
              {p.sulco_atual && <span className="font-semibold text-text-sec">{p.sulco_atual} mm</span>}
              {(p.eixo || p.lado) && <span>{[p.eixo, p.lado].filter(Boolean).join(' · ')}</span>}
              {(p.marca || p.medida) && <span className="truncate">{[p.marca, p.medida].filter(Boolean).join(' · ')}</span>}
              {p.dot && <span>DOT {p.dot}</span>}
            </>
          }
        />
      ))}
    </ListaCompacta>
    <div className="hidden overflow-hidden rounded-lg border border-border bg-card shadow-sm md:block">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[1000px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <Th>
                Código
              </Th>
              <Th>
                Ativo pai
              </Th>
              <Th>
                Eixo / Lado
              </Th>
              <Th>
                Marca / Medida
              </Th>
              <Th>
                DOT
              </Th>
              <Th>
                Sulco
              </Th>
              <Th>
                Instalação
              </Th>
              <Th direita>
                Ações
              </Th>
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
                    <BotaoIcone
                      onClick={() => onEditar(p)}
                      title="Editar"
                      aria-label={`Editar ${p.codigo}`}
                      tom="editar"
                    >
                      <Pencil size={14} />
                    </BotaoIcone>
                    <BotaoIcone
                      onClick={() => onExcluir(p)}
                      title="Excluir"
                      aria-label={`Excluir ${p.codigo}`}
                      tom="perigo"
                    >
                      <Trash2 size={14} />
                    </BotaoIcone>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}
