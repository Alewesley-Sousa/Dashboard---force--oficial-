import { Eye, Pencil, Trash2 } from 'lucide-react';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';
import type { AtivoResponse } from '../hooks/useAtivosMutations';

type Props = {
  ativos: AtivoResponse[];
  carregando: boolean;
  onVerDetalhes: (ativo: AtivoResponse) => void;
  onEditar: (ativo: AtivoResponse) => void;
  onExcluir: (ativo: AtivoResponse) => void;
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

function StatusPill({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
        disponivel ? 'bg-a/20 text-[#2FA861]' : 'bg-d/20 text-[#D45555]',
      )}
    >
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}

export function AtivosTable({
  ativos,
  carregando,
  onVerDetalhes,
  onEditar,
  onExcluir,
}: Props) {
  if (carregando && ativos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Carregando ativos...
      </div>
    );
  }

  if (ativos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Nenhum ativo encontrado. Clique em <strong className="text-text">Novo ativo</strong> para começar.
      </div>
    );
  }

  return (
    <>
    {/* Mobile: linhas compactas (toque no corpo abre os detalhes) */}
    <ul className="divide-y divide-border-sub overflow-hidden rounded-lg border border-border bg-card shadow-sm md:hidden">
      {ativos.map((a) => (
        <li key={a.id} className="flex items-center gap-1 py-1 pl-3 pr-1">
          <button
            type="button"
            onClick={() => onVerDetalhes(a)}
            aria-label={`Ver detalhes de ${a.codigo}`}
            className="flex min-w-0 flex-1 flex-col gap-1 py-1.5 text-left"
          >
            <span className="flex items-baseline gap-2">
              <span className="text-[0.8125rem] font-bold text-text">{a.codigo}</span>
              <span className="min-w-0 truncate text-[0.75rem] text-text-sec">{a.placa ?? '—'}</span>
            </span>
            <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.6875rem] text-text-ter">
              <ClassePill classe={a.classe} />
              <StatusPill disponivel={a.disponivel} />
              <span className="truncate">{[a.contrato, a.tipo].filter(Boolean).join(' · ') || '—'}</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => onEditar(a)}
            aria-label={`Editar ${a.codigo}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-text-sec transition active:bg-accent-soft hover:text-accent"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => onExcluir(a)}
            aria-label={`Excluir ${a.codigo}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-text-sec transition active:bg-d/15 hover:text-d"
          >
            <Trash2 size={15} />
          </button>
        </li>
      ))}
    </ul>

    {/* Tablet/desktop: tabela */}
    <div className="hidden overflow-hidden rounded-lg border border-border bg-card shadow-sm md:block">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Código</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Placa</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Contrato</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Tipo</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Classe</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Disponível</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-right text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Ações</th>
            </tr>
          </thead>
          <tbody>
            {ativos.map((a) => (
              <tr
                key={a.id}
                className="border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5"
              >
                <td className="px-3 py-2.5 font-semibold text-text">{a.codigo}</td>
                <td className="px-3 py-2.5 text-text">{a.placa ?? '—'}</td>
                <td className="px-3 py-2.5 text-text">{a.contrato ?? '—'}</td>
                <td className="px-3 py-2.5 text-text-sec">{a.tipo ?? '—'}</td>
                <td className="px-3 py-2.5"><ClassePill classe={a.classe} /></td>
                <td className="px-3 py-2.5"><StatusPill disponivel={a.disponivel} /></td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onVerDetalhes(a)}
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${a.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent/10 hover:text-accent"
                    >
                      <Eye size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditar(a)}
                      title="Editar"
                      aria-label={`Editar ${a.codigo}`}
                      className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExcluir(a)}
                      title="Excluir"
                      aria-label={`Excluir ${a.codigo}`}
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
