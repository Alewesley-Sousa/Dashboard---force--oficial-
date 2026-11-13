import { useState } from 'react';
import { ListChecks, CircleDot, ChevronRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import { SubAtivosDoAtivoDrawer } from './SubAtivosDoAtivoDrawer';
import { EsquemaPneus } from './EsquemaPneus';
import { cn } from '@/lib/utils';

type Props = {
  ativoCodigo: string;
};

function useContagens(ativoCodigo: string) {
  const subs = useQuery({
    queryKey: ['contagem-sub-ativos', ativoCodigo],
    queryFn: async () => {
      const r = await apiFetch<{ total: number }>('/sub-ativos', {
        query: { ativo: ativoCodigo, page: 1, pageSize: 1 },
      });
      return r.total;
    },
    staleTime: 30_000,
  });

  const pneus = useQuery({
    queryKey: ['contagem-pneus', ativoCodigo],
    queryFn: async () => {
      const r = await apiFetch<{ total: number }>('/pneus', {
        query: { ativo: ativoCodigo, page: 1, pageSize: 1 },
      });
      return r.total;
    },
    staleTime: 30_000,
  });

  return {
    subAtivos: subs.data ?? null,
    pneus: pneus.data ?? null,
    carregando: subs.isLoading || pneus.isLoading,
  };
}

type TicketProps = {
  icone: typeof ListChecks;
  titulo: string;
  subtitulo: string;
  onClick: () => void;
  cor: 'azul' | 'ciano';
  contagem: number | null;
  carregandoContagem: boolean;
  index: number;
};

function Ticket({
  icone: Icone,
  titulo,
  subtitulo,
  onClick,
  cor,
  contagem,
  carregandoContagem,
  index,
}: TicketProps) {
  const [hovered, setHovered] = useState(false);

  const paleta = {
    azul: {
      borda: 'border-accent/30',
      bordaHover: 'hover:border-accent',
      iconeBg: 'bg-accent/12',
      iconeCor: 'text-accent',
      badgeBg: 'bg-accent/15',
      badgeCor: 'text-accent',
      barra: 'bg-accent',
      shadow: 'hover:shadow-[0_6px_16px_rgba(4,75,217,0.25)]',
    },
    ciano: {
      borda: 'border-[#04B2D9]/30',
      bordaHover: 'hover:border-[#04B2D9]',
      iconeBg: 'bg-[#04B2D9]/12',
      iconeCor: 'text-[#04B2D9]',
      badgeBg: 'bg-[#04B2D9]/15',
      badgeCor: 'text-[#04B2D9]',
      barra: 'bg-[#04B2D9]',
      shadow: 'hover:shadow-[0_6px_16px_rgba(4,178,217,0.25)]',
    },
  }[cor];

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'group relative flex w-[170px] items-center gap-2.5 overflow-hidden rounded-lg border bg-card px-3 py-2 text-left',
        'transition-all duration-[400ms] ease-out',
        paleta.borda,
        paleta.bordaHover,
        paleta.shadow,
        'hover:-translate-y-0.5',
      )}
      style={{
        animation: `force-ticket-in 500ms cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 80}ms backwards`,
      }}
    >
      <span
        className={cn(
          'absolute left-0 top-0 h-full w-[2px] transition-opacity duration-300',
          paleta.barra,
          hovered ? 'opacity-100' : 'opacity-40',
        )}
      />

      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-transform duration-[400ms]',
          paleta.iconeBg,
          paleta.iconeCor,
          hovered && 'scale-110',
        )}
      >
        <Icone size={16} />
      </span>

      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[0.75rem] font-semibold text-text">{titulo}</span>
          {carregandoContagem ? (
            <span className="h-3 w-5 shrink-0 animate-pulse rounded-full bg-hover" />
          ) : contagem !== null ? (
            <span className={cn('shrink-0 rounded-full px-1.5 text-[0.5625rem] font-bold', paleta.badgeBg, paleta.badgeCor)}>
              {contagem}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[0.625rem] text-text-ter">{subtitulo}</span>
      </span>

      <ChevronRight
        size={12}
        className={cn(
          'shrink-0 transition-all duration-[400ms]',
          paleta.iconeCor,
          hovered ? 'translate-x-0 opacity-100' : '-translate-x-1 opacity-0',
        )}
      />
    </button>
  );
}

export function AtivoFormSidePanel({ ativoCodigo }: Props) {
  const [subAberto, setSubAberto] = useState(false);
  const [pneusAberto, setPneusAberto] = useState(false);
  const contagens = useContagens(ativoCodigo);

  return (
    <>
      <style>{`
        @keyframes force-ticket-in {
          0% { opacity: 0; transform: translateX(-16px) scale(0.92); }
          60% { opacity: 1; transform: translateX(2px) scale(1.02); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
      `}</style>

      <div className="flex flex-col gap-2">
        <Ticket
          icone={ListChecks}
          titulo="Sub-ativos"
          subtitulo="Ver os vinculados"
          onClick={() => setSubAberto(true)}
          cor="azul"
          contagem={contagens.subAtivos}
          carregandoContagem={contagens.carregando}
          index={0}
        />
        <Ticket
          icone={CircleDot}
          titulo="Pneus"
          subtitulo="Esquema por eixo"
          onClick={() => setPneusAberto(true)}
          cor="ciano"
          contagem={contagens.pneus}
          carregandoContagem={contagens.carregando}
          index={1}
        />
      </div>

      <SubAtivosDoAtivoDrawer
        ativoCodigo={ativoCodigo}
        aberto={subAberto}
        onFechar={() => setSubAberto(false)}
      />
      <EsquemaPneus
        ativoCodigo={ativoCodigo}
        aberto={pneusAberto}
        onFechar={() => setPneusAberto(false)}
      />
    </>
  );
}