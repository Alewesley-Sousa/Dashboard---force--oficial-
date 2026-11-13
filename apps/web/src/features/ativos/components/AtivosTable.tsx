import { useRotulosTabela } from '@/hooks/useRotulosTabela';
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

export function AtivosTable({
  ativos,
  carregando,
  onVerDetalhes,
  onEditar,
  onExcluir,
}: Props) {
  const tabelaRef = useRotulosTabela();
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
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="w-full overflow-x-auto">
        <table ref={tabelaRef} className="tabela-cartoes w-full min-w-[900px] border-collapse text-xs">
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
                <td className="px-3 py-2.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
                      a.disponivel ? 'bg-a/20 text-[#2FA861]' : 'bg-d/20 text-[#D45555]',
                    )}
                  >
                    {a.disponivel ? 'Disponível' : 'Indisponível'}
                  </span>
                </td>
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
  );
}