import { CheckCircle2, ChevronRight, Package, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ============================================================
   COMPONENTE: CARD DE ALVO (ATIVO OU SUB-ATIVO)
   ============================================================ */

export function CardAlvo({
  tipo,
  codigo,
  descricao,
  ativo,
  onClick,
}: {
  tipo: 'ativo' | 'sub_ativo';
  codigo: string;
  descricao: string;
  ativo: boolean;
  onClick: () => void;
}) {
  const ehAtivo = tipo === 'ativo';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex w-full items-start gap-3 overflow-hidden rounded-xl border-2 p-3 text-left transition-all duration-200',
        ativo
          ? ehAtivo
            ? 'border-accent bg-accent/[0.06] shadow-[0_4px_14px_rgba(4,75,217,0.15)]'
            : 'border-[#04B2D9] bg-[#04B2D9]/[0.06] shadow-[0_4px_14px_rgba(4,178,217,0.15)]'
          : 'border-border bg-card hover:border-accent/40',
      )}
    >
      {ativo && (
        <span
          className={cn(
            'absolute left-0 top-0 h-full w-1',
            ehAtivo ? 'bg-accent' : 'bg-[#04B2D9]',
          )}
        />
      )}

      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105',
          ativo
            ? ehAtivo
              ? 'bg-accent text-white'
              : 'bg-[#04B2D9] text-white'
            : ehAtivo
              ? 'bg-accent/10 text-accent'
              : 'bg-[#04B2D9]/10 text-[#04B2D9]',
        )}
      >
        {ehAtivo ? <Truck size={20} /> : <Package size={20} />}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            'text-[0.625rem] font-bold uppercase tracking-[0.06em]',
            ativo
              ? ehAtivo
                ? 'text-accent'
                : 'text-[#04B2D9]'
              : 'text-text-ter',
          )}
        >
          {ehAtivo ? 'Ativo (veículo)' : 'Sub-ativo (item)'}
        </span>
        <span className="truncate text-[0.8125rem] font-bold text-text">
          {ehAtivo
            ? 'Avaria, vistoria ou manutenção no veículo'
            : 'Item vinculado ao veículo'}
        </span>
        <span className="truncate text-[0.65625rem] text-text-ter">{descricao}</span>
      </div>

      {ativo && (
        <CheckCircle2
          size={16}
          className={cn(
            'mt-1 shrink-0',
            ehAtivo ? 'text-accent' : 'text-[#04B2D9]',
          )}
        />
      )}

      {!ativo && (
        <ChevronRight
          size={14}
          className="mt-1 shrink-0 text-text-ter transition-transform group-hover:translate-x-0.5"
        />
      )}

      {codigo && (
        <div className="absolute bottom-1 right-2 rounded bg-card px-1.5 py-0.5 font-mono text-[0.5625rem] font-bold text-text-ter shadow-sm">
          {codigo}
        </div>
      )}
    </button>
  );
}
