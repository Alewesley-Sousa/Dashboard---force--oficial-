import { useRotulosTabela } from '@/hooks/useRotulosTabela';
import { Eye, Pencil, Trash2, AlertTriangle, ClipboardList, Wrench, MapPin, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { EventoResponse } from '../hooks/useEventosMutations';

type Props = {
  eventos: EventoResponse[];
  carregando: boolean;
  onVerDetalhes: (e: EventoResponse) => void;
  onEditar: (e: EventoResponse) => void;
  onExcluir: (e: EventoResponse) => void;
};

function IconeTipo({ tipo }: { tipo: string }) {
  const t = tipo.toLowerCase();
  if (t.includes('avaria')) return AlertTriangle;
  if (t.includes('vistoria')) return ClipboardList;
  if (t.includes('manuten')) return Wrench;
  if (t.includes('moviment')) return MapPin;
  return FileText;
}

function BadgeStatus({ status }: { status: string | null }) {
  if (!status) return <span className="text-[0.625rem] text-text-ter">—</span>;
  const s = status.toLowerCase();
  const cor = s.includes('aberto')
    ? 'bg-c/15 text-[#8F6D2E] ring-1 ring-c/30'
    : s.includes('andamento')
      ? 'bg-accent/15 text-accent ring-1 ring-accent/30'
      : s.includes('resolv')
        ? 'bg-a/15 text-[#376F51] ring-1 ring-a/30'
        : s.includes('cancel')
          ? 'bg-border text-text-sec'
          : 'bg-border text-text-sec';
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold', cor)}>
      {status}
    </span>
  );
}

function formatarData(data: string): string {
  const d = new Date(data);
  if (isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function EventosTable({
  eventos,
  carregando,
  onVerDetalhes,
  onEditar,
  onExcluir,
}: Props) {
  const tabelaRef = useRotulosTabela();
  if (carregando && eventos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Carregando eventos...
      </div>
    );
  }

  if (eventos.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-text-ter">
        Nenhum evento encontrado. Clique em <strong className="text-text">Novo evento</strong> para começar.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="w-full overflow-x-auto">
        <table ref={tabelaRef} className="tabela-cartoes w-full min-w-[1000px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Data</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Tipo</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Descrição</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Alvo</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Status</th>
              <th className="whitespace-nowrap px-3 py-2.5 text-right text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Ações</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((e) => {
              const Icone = IconeTipo({ tipo: e.tipo });
              return (
                <tr
                  key={e.id}
                  className="border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[0.6875rem] text-text">
                    {formatarData(e.data_evento)}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <Icone size={12} className="shrink-0 text-text-ter" />
                      <span className="truncate text-[0.71875rem] font-medium text-text">{e.tipo}</span>
                    </div>
                  </td>
                  <td className="max-w-[280px] px-3 py-2.5 text-[0.6875rem] text-text-sec">
                    <div className="truncate">{e.descricao}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    {e.ativo_codigo && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[0.625rem] font-medium text-accent">
                        🚛 {e.ativo_codigo}
                      </span>
                    )}
                    {e.sub_ativo_codigo && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#04B2D9]/10 px-2 py-0.5 text-[0.625rem] font-medium text-[#04B2D9]">
                        📦 {e.sub_ativo_codigo}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <BadgeStatus status={e.status} />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onVerDetalhes(e)}
                        title="Ver detalhes"
                        className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent/10 hover:text-accent"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditar(e)}
                        title="Editar"
                        className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onExcluir(e)}
                        title="Excluir"
                        className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}