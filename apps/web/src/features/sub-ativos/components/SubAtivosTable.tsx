import { LinhaCompacta, ListaCompacta } from '@/components/ui/LinhaCompacta';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';
import type { SubAtivoResponse } from '../hooks/useSubAtivosMutations';

type Props = {
  subAtivos: SubAtivoResponse[];
  carregando: boolean;
  onVerDetalhes: (s: SubAtivoResponse) => void;
  onEditar: (s: SubAtivoResponse) => void;
  onExcluir: (s: SubAtivoResponse) => void;
};

function ClassePill({ classe }: { classe: Classe }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
      style={{
        backgroundColor: `${cor}73`,
        color: textoEscuro ? '#0A0C12' : '#FFFFFF',
      }}
    >
      {LABELS_CLASSE[classe]}
    </span>
  );
}

export function SubAtivosTable({
  subAtivos,
  carregando,
  onVerDetalhes,
  onEditar,
  onExcluir,
}: Props) {
  if (carregando && subAtivos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Carregando sub-ativos...
      </div>
    );
  }

  if (subAtivos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Nenhum sub-ativo encontrado. Clique em{' '}
        <strong className="text-text">Novo sub-ativo</strong> para começar.
      </div>
    );
  }

  return (
    <>
    <ListaCompacta>
      {subAtivos.map((s) => (
        <LinhaCompacta
          key={s.id}
          nome={s.codigo}
          onAbrir={() => onVerDetalhes(s)}
          onEditar={() => onEditar(s)}
          onExcluir={() => onExcluir(s)}
          topo={
            <>
              <span className="text-[0.8125rem] font-bold text-text">{s.codigo}</span>
              <span className="min-w-0 truncate text-[0.75rem] text-text-sec">{s.tipo ?? '—'}</span>
            </>
          }
          base={
            <>
              <ClassePill classe={s.classe} />
              <span
                className={cn(
                  'inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
                  s.disponivel ? 'bg-a/20 text-[#2FA861]' : 'bg-d/20 text-[#D45555]',
                )}
              >
                {s.disponivel ? 'Disponível' : 'Indisponível'}
              </span>
              <span className="font-medium text-accent">{s.ativo_pai_codigo}</span>
              <span className="truncate">{[s.marca, s.modelo].filter(Boolean).join(' / ')}</span>
            </>
          }
        />
      ))}
    </ListaCompacta>
    <div className="hidden overflow-hidden rounded-lg border border-border bg-card shadow-sm md:block">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Código</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Tipo</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Ativo pai</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Marca / Modelo</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Classe</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Disponível</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-right text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Ações</th>
            </tr>
          </thead>
          <tbody>
            {subAtivos.map((s) => (
              <tr
                key={s.id}
                className="border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5"
              >
                <td className="px-3 py-2.5 font-semibold text-text">{s.codigo}</td>
                <td className="px-3 py-2.5 text-text">{s.tipo ?? '—'}</td>
                <td className="px-3 py-2.5 font-medium text-accent">{s.ativo_pai_codigo}</td>
                <td className="px-3 py-2.5 text-text-sec">
                  {s.marca || s.modelo ? (
                    <>
                      {s.marca ?? '—'}
                      {s.modelo && ` / ${s.modelo}`}
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <ClassePill classe={s.classe} />
                </td>
                <td className="px-3 py-2.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
                      s.disponivel
                        ? 'bg-a/20 text-[#2FA861]'
                        : 'bg-d/20 text-[#D45555]',
                    )}
                  >
                    {s.disponivel ? 'Disponível' : 'Indisponível'}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onVerDetalhes(s)}
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${s.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent/10 hover:text-accent"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditar(s)}
                      title="Editar"
                      aria-label={`Editar ${s.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExcluir(s)}
                      title="Excluir"
                      aria-label={`Excluir ${s.codigo}`}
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
    </>
  );
}
