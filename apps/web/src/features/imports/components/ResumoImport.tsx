import { useMemo, useState } from 'react';
import {
  Package,
  Box,
  CircleDot,
  FileText,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ehImportTudo,
  formatarDataHora,
  type ItemHistorico,
  type ResumoEntidade,
} from '../hooks/useImportar';
import { ErrosTabela } from './ErrosTabela';

type Props = {
  item: ItemHistorico;
};

const ENTIDADES_CONFIG = {
  ativos: {
    label: 'Ativos',
    icone: Package,
    cor: 'text-accent',
    bg: 'bg-accent/10',
    border: 'border-accent/25',
  },
  sub_ativos: {
    label: 'Sub-ativos',
    icone: Box,
    cor: 'text-[#04B2D9]',
    bg: 'bg-[#04B2D9]/10',
    border: 'border-[#04B2D9]/25',
  },
  pneus: {
    label: 'Pneus',
    icone: CircleDot,
    cor: 'text-[#B89040]',
    bg: 'bg-c/10',
    border: 'border-c/25',
  },
  eventos: {
    label: 'Eventos',
    icone: FileText,
    cor: 'text-[#8F6D2E]',
    bg: 'bg-c/10',
    border: 'border-c/25',
  },
} as const;

type ChaveEntidade = keyof typeof ENTIDADES_CONFIG;

/* ============================================================
   CARD DE UMA ENTIDADE
   ============================================================ */

function CardEntidade({
  chave,
  resumo,
}: {
  chave: ChaveEntidade;
  resumo: ResumoEntidade;
}) {
  const [expandido, setExpandido] = useState(false);
  const config = ENTIDADES_CONFIG[chave];
  const Icone = config.icone;

  const totalErros = resumo.erros.length;
  const temErros = totalErros > 0;
  const totalProcessados = resumo.criados + resumo.atualizados + resumo.ignorados;

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border bg-card transition',
        temErros ? 'border-c/30' : 'border-border-sub',
      )}
    >
      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-hover/30"
      >
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
            config.bg,
            config.cor,
          )}
        >
          <Icone size={16} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.75rem] font-bold text-text">{config.label}</span>
          <span className="text-[0.625rem] text-text-ter">
            {totalProcessados} linha{totalProcessados !== 1 ? 's' : ''} processada
            {totalProcessados !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {resumo.criados > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-a/15 px-2 py-0.5 text-[0.625rem] font-bold text-[#376F51]">
              <Plus size={9} />
              {resumo.criados}
            </span>
          )}
          {resumo.atualizados > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[0.625rem] font-bold text-accent">
              <RefreshCw size={9} />
              {resumo.atualizados}
            </span>
          )}
          {resumo.ignorados > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-c/15 px-2 py-0.5 text-[0.625rem] font-bold text-[#8F6D2E]">
              <XCircle size={9} />
              {resumo.ignorados}
            </span>
          )}
          {temErros && (
            <span className="flex items-center gap-1 rounded-full bg-d/15 px-2 py-0.5 text-[0.625rem] font-bold text-d">
              <AlertTriangle size={9} />
              {totalErros}
            </span>
          )}
          {expandido ? (
            <ChevronDown size={12} className="text-text-ter" />
          ) : (
            <ChevronRight size={12} className="text-text-ter" />
          )}
        </div>
      </button>

      {expandido && (
        <div className="border-t border-border-sub bg-subcard/30">
          {/* Stats resumidos */}
          <div className="grid grid-cols-4 gap-2 px-3 py-2">
            <div className="rounded border border-border-sub bg-card px-2 py-1.5">
              <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Criados
              </span>
              <span className="block text-sm font-bold text-[#376F51]">
                {resumo.criados}
              </span>
            </div>
            <div className="rounded border border-border-sub bg-card px-2 py-1.5">
              <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Atualizados
              </span>
              <span className="block text-sm font-bold text-accent">
                {resumo.atualizados}
              </span>
            </div>
            <div className="rounded border border-border-sub bg-card px-2 py-1.5">
              <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Ignorados
              </span>
              <span className="block text-sm font-bold text-[#8F6D2E]">
                {resumo.ignorados}
              </span>
            </div>
            <div className="rounded border border-border-sub bg-card px-2 py-1.5">
              <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Erros
              </span>
              <span className="block text-sm font-bold text-d">{totalErros}</span>
            </div>
          </div>

          {/* Tabela de erros */}
          {temErros && (
            <div className="border-t border-border-sub p-3">
              <ErrosTabela erros={resumo.erros} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function ResumoImport({ item }: Props) {
  const entidades = useMemo<
    Array<{ chave: ChaveEntidade; resumo: ResumoEntidade }>
  >(() => {
    if (ehImportTudo(item.resultado)) {
      return [
        { chave: 'ativos', resumo: item.resultado.ativos },
        { chave: 'sub_ativos', resumo: item.resultado.sub_ativos },
        { chave: 'pneus', resumo: item.resultado.pneus },
        { chave: 'eventos', resumo: item.resultado.eventos },
      ];
    }
    // Individual
    return [
      {
        chave: item.tipo as ChaveEntidade,
        resumo: item.resultado as ResumoEntidade,
      },
    ];
  }, [item]);

  const totais = useMemo(() => {
    let criados = 0;
    let atualizados = 0;
    let ignorados = 0;
    let erros = 0;
    entidades.forEach(({ resumo }) => {
      criados += resumo.criados;
      atualizados += resumo.atualizados;
      ignorados += resumo.ignorados;
      erros += resumo.erros.length;
    });
    return { criados, atualizados, ignorados, erros };
  }, [entidades]);

  return (
    <div className="flex flex-col gap-3">
      {/* Cabeçalho */}
      <div
        className={cn(
          'flex items-start gap-3 rounded-lg border p-3',
          item.sucesso
            ? 'border-a/30 bg-a/[0.04]'
            : 'border-d/30 bg-d/[0.04]',
        )}
      >
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            item.sucesso ? 'bg-a/15 text-a' : 'bg-d/15 text-d',
          )}
        >
          {item.sucesso ? (
            <CheckCircle2 size={20} />
          ) : (
            <AlertTriangle size={20} />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[0.8125rem] font-bold text-text">
            {item.sucesso ? 'Importação concluída' : 'Importação com erros'}
          </span>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[0.65625rem] text-text-ter">
            <span className="flex items-center gap-1">
              <Clock size={10} />
              {formatarDataHora(item.data)}
            </span>
            <span>{item.arquivo}</span>
            <span>{item.tempoMs} ms</span>
          </div>
        </div>
      </div>

      {/* Total geral */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-a/30 bg-a/[0.04] p-2.5">
          <div className="flex items-center gap-1">
            <Plus size={10} className="text-[#376F51]" />
            <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
              Criados
            </span>
          </div>
          <span className="block text-lg font-bold text-[#376F51]">
            {totais.criados}
          </span>
        </div>
        <div className="rounded-lg border border-accent/30 bg-accent/[0.04] p-2.5">
          <div className="flex items-center gap-1">
            <RefreshCw size={10} className="text-accent" />
            <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
              Atualizados
            </span>
          </div>
          <span className="block text-lg font-bold text-accent">
            {totais.atualizados}
          </span>
        </div>
        <div className="rounded-lg border border-c/30 bg-c/[0.04] p-2.5">
          <div className="flex items-center gap-1">
            <XCircle size={10} className="text-[#8F6D2E]" />
            <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
              Ignorados
            </span>
          </div>
          <span className="block text-lg font-bold text-[#8F6D2E]">
            {totais.ignorados}
          </span>
        </div>
        <div className="rounded-lg border border-d/30 bg-d/[0.04] p-2.5">
          <div className="flex items-center gap-1">
            <AlertTriangle size={10} className="text-d" />
            <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
              Erros
            </span>
          </div>
          <span className="block text-lg font-bold text-d">{totais.erros}</span>
        </div>
      </div>

      {/* Por entidade */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <TrendingUp size={11} className="text-text-ter" />
          <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            Detalhes por entidade
          </span>
        </div>
        {entidades.map(({ chave, resumo }) => (
          <CardEntidade key={chave} chave={chave} resumo={resumo} />
        ))}
      </div>
    </div>
  );
}