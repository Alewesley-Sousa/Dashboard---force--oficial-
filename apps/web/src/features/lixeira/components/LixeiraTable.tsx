import { useConfiguracoes } from '@/features/configuracoes/hooks/useConfiguracoes';
import { useState } from 'react';
import {
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Clock,
  Package,
  Box,
  CircleDot,
  FileText,
  Loader2,
  Inbox,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  formatarTempoExcluido,
  corTempoExcluido,
  type TipoLixeira,
  type ItemGenerico,
} from '../hooks/useLixeira';

type Props = {
  tipo: TipoLixeira;
  items: ItemGenerico[];
  carregando: boolean;
  onRestaurar: (codigo: string) => void | Promise<void>;
  restaurando: string | null;
};

const ENTIDADES_CONFIG = {
  ativos: {
    icone: Package,
    cor: 'text-accent',
    bg: 'bg-accent/10',
    label: 'Ativo',
    coluna2: 'Placa',
    coluna3: 'Contrato',
  },
  'sub-ativos': {
    icone: Box,
    cor: 'text-[#04B2D9]',
    bg: 'bg-[#04B2D9]/10',
    label: 'Sub-ativo',
    coluna2: 'Ativo pai',
    coluna3: 'Tipo',
  },
  pneus: {
    icone: CircleDot,
    cor: 'text-[#B89040]',
    bg: 'bg-c/10',
    label: 'Pneu',
    coluna2: 'Ativo pai',
    coluna3: 'Posição',
  },
  eventos: {
    icone: FileText,
    cor: 'text-[#8F6D2E]',
    bg: 'bg-c/10',
    label: 'Evento',
    coluna2: 'Ativo',
    coluna3: 'Tipo',
  },
} as const;

/* ============================================================
   EMPTY STATE
   ============================================================ */

function EmptyState({ tipo }: { tipo: TipoLixeira }) {
  const config = ENTIDADES_CONFIG[tipo];
  const Icone = config.icone;

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card py-16">
      <div
        className={cn(
          'flex h-20 w-20 items-center justify-center rounded-full',
          config.bg,
          config.cor,
        )}
      >
        <Icone size={32} />
      </div>
      <div className="text-center">
        <p className="text-[0.875rem] font-semibold text-text">
          Lixeira vazia
        </p>
        <p className="mt-1 max-w-[320px] text-[0.71875rem] leading-snug text-text-ter">
          Nenhum {config.label.toLowerCase()} foi excluído ainda. Quando você
          excluir algo, ele aparece aqui e pode ser restaurado.
        </p>
      </div>
      <div className="mt-2 flex items-center gap-1.5 rounded-full bg-subcard px-3 py-1.5 text-[0.625rem] text-text-ter">
        <Inbox size={10} />
        <span>Soft delete · nada é perdido</span>
      </div>
    </div>
  );
}

/* ============================================================
   SKELETON
   ============================================================ */

function SkeletonLinha() {
  return (
    <tr className="border-b border-border-sub">
      <td className="px-2 py-3" />
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-hover" />
        </td>
      ))}
    </tr>
  );
}

/* ============================================================
   ITEM EXPANDIDO
   ============================================================ */

function ItemExpandido({
  detalhes,
  tipo,
}: {
  detalhes?: Record<string, string | null | undefined>;
  tipo: TipoLixeira;
}) {
  if (!detalhes) return null;

  const entradas = Object.entries(detalhes).filter(
    ([, v]) => v !== null && v !== undefined && v !== '',
  );

  if (entradas.length === 0) {
    return (
      <div className="p-3 text-[0.6875rem] italic text-text-ter">
        Sem detalhes adicionais
      </div>
    );
  }

  return (
    <div className="bg-subcard/40 px-4 py-3">
      <div className="mb-2 flex items-center gap-1">
        <span
          className={cn(
            'h-1 w-1 rounded-full',
            ENTIDADES_CONFIG[tipo].cor.replace('text-', 'bg-'),
          )}
        />
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          Detalhes do {ENTIDADES_CONFIG[tipo].label.toLowerCase()}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
        {entradas.map(([chave, valor]) => (
          <div key={chave} className="flex flex-col">
            <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
              {chave}
            </span>
            <span className="truncate text-[0.6875rem] text-text">
              {String(valor)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function LixeiraTable({
  tipo,
  items,
  carregando,
  onRestaurar,
  restaurando,
}: Props) {
  const { config: regras } = useConfiguracoes();
  const diasAntigo = regras.lixeira_antiga_dias;
  const [expandidos, setExpandidos] = useState<Set<string | number>>(new Set());
  const config = ENTIDADES_CONFIG[tipo];

  function toggleExpandido(id: string | number) {
    setExpandidos((prev) => {
      const novo = new Set(prev);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }

  if (carregando && items.length === 0) {
    return (
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <table className="w-full border-collapse text-xs">
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonLinha key={i} />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyState tipo={tipo} />;
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-subcard">
            <tr className="border-b border-border">
              <th className="w-8 px-2 py-2.5" />
              <th className="px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Código
              </th>
              <th className="px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                {config.coluna2}
              </th>
              <th className="px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                {config.coluna3}
              </th>
              <th className="px-3 py-2.5 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Excluído
              </th>
              <th className="px-3 py-2.5 text-right text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Ação
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const tempo = formatarTempoExcluido(item.excluido_em);
              const corTempo = corTempoExcluido(tempo.diasAtras, diasAntigo);
              const estaExpandido = expandidos.has(item.id);
              const estaRestaurando = restaurando === item.codigo;

              return (
                <Fragment key={item.id}>
                  <tr
                    className={cn(
                      'cursor-pointer border-b border-border-sub transition-all',
                      estaExpandido
                        ? 'bg-accent/[0.03]'
                        : 'hover:bg-accent/[0.02]',
                    )}
                    onClick={() => toggleExpandido(item.id)}
                    style={{
                      animation: `lixeira-row-in 300ms ease-out ${index * 40}ms backwards`,
                    }}
                  >
                    <td className="px-2 py-2.5 text-center">
                      {estaExpandido ? (
                        <ChevronDown size={12} className="text-text-ter" />
                      ) : (
                        <ChevronRight size={12} className="text-text-ter" />
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[0.6875rem] font-bold text-text">
                      {item.codigo}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5 text-[0.71875rem] text-text-sec">
                      {item.detalhes?.[config.coluna2] ?? '—'}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2.5 text-[0.71875rem] text-text-sec">
                      {item.detalhes?.[config.coluna3] ?? '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full bg-subcard px-2 py-0.5 text-[0.625rem] font-semibold',
                          corTempo,
                        )}
                      >
                        <Clock size={9} />
                        {tempo.texto}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void onRestaurar(item.codigo);
                          }}
                          disabled={!!restaurando}
                          className={cn(
                            'flex items-center gap-1 rounded-md border border-a/30 bg-a/[0.06] px-2 py-1 text-[0.65625rem] font-semibold text-[#376F51] transition-all',
                            'hover:border-a hover:bg-a hover:text-white hover:scale-105',
                            'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100',
                          )}
                        >
                          {estaRestaurando ? (
                            <>
                              <Loader2 size={10} className="animate-spin" />
                              Restaurando...
                            </>
                          ) : (
                            <>
                              <RotateCcw size={10} />
                              Restaurar
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {estaExpandido && (
                    <tr
                      key={`${item.id}-exp`}
                      className="border-b border-border-sub"
                    >
                      <td colSpan={6} className="p-0">
                        <ItemExpandido detalhes={item.detalhes} tipo={tipo} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <style>{`
        @keyframes lixeira-row-in {
          0% {
            opacity: 0;
            transform: translateX(-8px);
          }
          100% {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}

import { Fragment } from 'react';