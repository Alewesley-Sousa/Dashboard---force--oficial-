import { Eye, Pencil, Trash2 } from 'lucide-react';
import { LinhaCompacta, ListaCompacta } from '@/components/ui/LinhaCompacta';
import { ClassePill, StatusPill } from '@/components/ui/pills';
import type { AtivoResponse } from '../hooks/useAtivosMutations';
import { Th } from '@/components/ui/Th';
import { BotaoIcone } from '@/components/ui/BotaoIcone';

type Props = {
  ativos: AtivoResponse[];
  carregando: boolean;
  onVerDetalhes: (ativo: AtivoResponse) => void;
  onEditar: (ativo: AtivoResponse) => void;
  onExcluir: (ativo: AtivoResponse) => void;
};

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
    <ListaCompacta>
      {ativos.map((a) => (
        <LinhaCompacta
          key={a.id}
          nome={a.codigo}
          onAbrir={() => onVerDetalhes(a)}
          onEditar={() => onEditar(a)}
          onExcluir={() => onExcluir(a)}
          topo={
            <>
              <span className="text-[0.8125rem] font-bold text-text">{a.codigo}</span>
              <span className="min-w-0 truncate text-[0.75rem] text-text-sec">{a.placa ?? '—'}</span>
            </>
          }
          base={
            <>
              <ClassePill classe={a.classe} />
              <StatusPill disponivel={a.disponivel} />
              <span className="truncate">{[a.contrato, a.tipo].filter(Boolean).join(' · ') || '—'}</span>
            </>
          }
        />
      ))}
    </ListaCompacta>

    {/* Tablet/desktop: tabela */}
    <div className="hidden overflow-hidden rounded-lg border border-border bg-card shadow-sm md:block">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border bg-subcard">
              <Th>Código</Th>
              <Th>Placa</Th>
              <Th>Contrato</Th>
              <Th>Tipo</Th>
              <Th>Classe</Th>
              <Th>Disponível</Th>
              <Th direita>Ações</Th>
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
                    <BotaoIcone
                      onClick={() => onVerDetalhes(a)}
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${a.codigo}`}
                      tom="ver"
                    >
                      <Eye size={14} />
                    </BotaoIcone>
                    <BotaoIcone
                      onClick={() => onEditar(a)}
                      title="Editar"
                      aria-label={`Editar ${a.codigo}`}
                      tom="editar"
                    >
                      <Pencil size={14} />
                    </BotaoIcone>
                    <BotaoIcone
                      onClick={() => onExcluir(a)}
                      title="Excluir"
                      aria-label={`Excluir ${a.codigo}`}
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
