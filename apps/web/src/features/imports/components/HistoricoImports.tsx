import { useState } from 'react';
import {
  History,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatarDataHora, formatarTamanho, type ItemHistorico } from '../hooks/useImportar';
import { ResumoImport } from './ResumoImport';

type Props = {
  historico: ItemHistorico[];
  onLimpar: () => void;
};

export function HistoricoImports({ historico, onLimpar }: Props) {
  const [expandido, setExpandido] = useState<string | null>(
    historico[0]?.id ?? null,
  );

  if (historico.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <History size={11} className="text-text-ter" />
          <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            Histórico desta sessão ({historico.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onLimpar}
          className="flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[0.625rem] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white"
        >
          <Trash2 size={9} />
          Limpar
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {historico.map((item) => {
          const aberto = expandido === item.id;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <button
                type="button"
                onClick={() => setExpandido(aberto ? null : item.id)}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-hover/30"
              >
                <div
                  className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                    item.sucesso
                      ? 'bg-a/15 text-a'
                      : 'bg-d/15 text-d',
                  )}
                >
                  {item.sucesso ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertTriangle size={16} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[0.75rem] font-semibold text-text">
                      {item.arquivo}
                    </span>
                    <span className="rounded bg-subcard px-1.5 py-0.5 font-mono text-[0.5625rem] font-bold uppercase text-text-ter">
                      {item.tipo === 'tudo' ? 'Tudo' : item.tipo}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.625rem] text-text-ter">
                    <span className="flex items-center gap-1">
                      <Clock size={9} />
                      {formatarDataHora(item.data)}
                    </span>
                    <span>{formatarTamanho(item.tamanho)}</span>
                    <span>{item.tempoMs} ms</span>
                  </div>
                </div>

                {aberto ? (
                  <ChevronDown size={14} className="shrink-0 text-text-ter" />
                ) : (
                  <ChevronRight size={14} className="shrink-0 text-text-ter" />
                )}
              </button>

              {aberto && (
                <div className="border-t border-border-sub p-3">
                  <ResumoImport item={item} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}