import { LinhaCompacta, ListaCompacta } from '@/components/ui/LinhaCompacta';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import { ClassePill } from '@/components/ui/pills';
import { cn } from '@/lib/utils';
import type { SubAtivoResponse } from '../hooks/useSubAtivosMutations';
import { Th } from '@/components/ui/Th';
import { BotaoIcone } from '@/components/ui/BotaoIcone';

type Props = {
  subAtivos: SubAtivoResponse[];
  carregando: boolean;
  onVerDetalhes: (s: SubAtivoResponse) => void;
  onEditar: (s: SubAtivoResponse) => void;
  onExcluir: (s: SubAtivoResponse) => void;
};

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
              <Th>Código</Th>
              <Th>Tipo</Th>
              <Th>Ativo pai</Th>
              <Th>Marca / Modelo</Th>
              <Th>Classe</Th>
              <Th>Disponível</Th>
              <Th direita>Ações</Th>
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
                    <BotaoIcone
                      onClick={() => onVerDetalhes(s)}
                      title="Ver detalhes"
                      aria-label={`Ver detalhes de ${s.codigo}`}
                      tom="ver"
                    >
                      <Eye size={14} />
                    </BotaoIcone>
                    <BotaoIcone
                      onClick={() => onEditar(s)}
                      title="Editar"
                      aria-label={`Editar ${s.codigo}`}
                      tom="editar"
                    >
                      <Pencil size={14} />
                    </BotaoIcone>
                    <BotaoIcone
                      onClick={() => onExcluir(s)}
                      title="Excluir"
                      aria-label={`Excluir ${s.codigo}`}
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
