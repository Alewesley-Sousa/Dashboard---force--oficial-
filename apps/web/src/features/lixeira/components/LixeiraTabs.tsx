import {
  Package,
  Box,
  CircleDot,
  FileText,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TipoLixeira } from '../hooks/useLixeira';

type Props = {
  tipo: TipoLixeira;
  onChange: (tipo: TipoLixeira) => void;
  contagens: Record<TipoLixeira, number>;
};

const TABS: Array<{
  id: TipoLixeira;
  label: string;
  icone: typeof Package;
  cor: string;
  bg: string;
}> = [
  {
    id: 'ativos',
    label: 'Ativos',
    icone: Package,
    cor: 'text-accent',
    bg: 'bg-accent/10',
  },
  {
    id: 'sub-ativos',
    label: 'Sub-ativos',
    icone: Box,
    cor: 'text-[#04B2D9]',
    bg: 'bg-[#04B2D9]/10',
  },
  {
    id: 'pneus',
    label: 'Pneus',
    icone: CircleDot,
    cor: 'text-[#B89040]',
    bg: 'bg-c/10',
  },
  {
    id: 'eventos',
    label: 'Eventos',
    icone: FileText,
    cor: 'text-[#8F6D2E]',
    bg: 'bg-c/10',
  },
];

export function LixeiraTabs({ tipo, onChange, contagens }: Props) {
  const total = Object.values(contagens).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {TABS.map((tab) => {
          const ativa = tipo === tab.id;
          const Icone = tab.icone;
          const count = contagens[tab.id] ?? 0;
          const vazia = count === 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                'group relative flex items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-[0.71875rem] font-semibold transition-all',
                ativa
                  ? 'border-accent bg-accent text-white shadow-sm'
                  : vazia
                    ? 'border-border bg-card text-text-ter opacity-60 hover:opacity-100'
                    : 'border-border bg-card text-text-sec hover:border-accent/50 hover:bg-accent-soft',
              )}
            >
              <Icone
                size={12}
                className={ativa ? 'text-white' : vazia ? 'text-text-ter' : tab.cor}
              />
              {tab.label}
              <span
                className={cn(
                  'rounded-full px-1.5 text-[0.5625rem] font-bold',
                  ativa
                    ? 'bg-white/20 text-white'
                    : vazia
                      ? 'bg-border text-text-ter'
                      : `${tab.bg} ${tab.cor}`,
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Contador total */}
      <div className="flex items-center gap-1.5 text-[0.65625rem] text-text-ter">
        <Trash2 size={10} />
        <span>
          <strong className="text-text">{total}</strong>{' '}
          {total === 1 ? 'item' : 'itens'} na lixeira
        </span>
      </div>
    </div>
  );
}