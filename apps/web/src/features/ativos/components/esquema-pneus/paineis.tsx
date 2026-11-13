import { Truck } from 'lucide-react';
import { useLimitesSulco } from '@/features/configuracoes/hooks/useConfiguracoes';
import { cn } from '@/lib/utils';
import { PALETA_SUAVE, type VeiculoInfo } from './tipos';
import { type Agrupamento } from './dados';

/* ============================================================
   7) PAINEL DE ESTATÍSTICAS
   ============================================================ */

export function PainelEstatisticas({
  agrupamento,
  veiculo,
}: {
  agrupamento: Agrupamento;
  veiculo: VeiculoInfo;
}) {
  const { eixos, reservas, eixosComAlerta, eixosComPneuCritico, totalPneus, mediaSulco } = agrupamento;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div className="flex flex-col rounded-lg border border-border-sub bg-subcard p-2.5">
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">Pneus</span>
        <span className="mt-0.5 text-lg font-bold leading-none text-text">{totalPneus}</span>
      </div>
      <div className="flex flex-col rounded-lg border border-border-sub bg-subcard p-2.5">
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">Eixos</span>
        <span className="mt-0.5 text-lg font-bold leading-none text-text">{eixos.length}</span>
      </div>
      <div className="flex flex-col rounded-lg border border-border-sub bg-subcard p-2.5">
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">Sulco médio</span>
        <span className={cn('mt-0.5 text-lg font-bold leading-none', mediaSulco == null ? 'text-text-ter' : mediaSulco < 3 ? 'text-d' : mediaSulco < 6 ? 'text-c' : 'text-a')}>
          {mediaSulco != null ? `${mediaSulco}mm` : '—'}
        </span>
      </div>
      <div className={cn('flex flex-col rounded-lg border p-2.5', eixosComPneuCritico > 0 ? 'border-d/30 bg-d/5' : eixosComAlerta > 0 ? 'border-c/30 bg-c/5' : 'border-a/30 bg-a/5')}>
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">Alertas</span>
        <span className={cn('mt-0.5 text-lg font-bold leading-none', eixosComPneuCritico > 0 ? 'text-d' : eixosComAlerta > 0 ? 'text-c' : 'text-a')}>
          {eixosComPneuCritico > 0 ? `${eixosComPneuCritico} crítico${eixosComPneuCritico > 1 ? 's' : ''}` : eixosComAlerta > 0 ? `${eixosComAlerta} atenção` : 'OK'}
        </span>
      </div>
      <div className="col-span-2 flex items-center gap-2 rounded-lg border border-border-sub bg-subcard p-2.5 sm:col-span-4">
        <Truck size={16} className="shrink-0 text-accent opacity-70" />
        <div className="flex flex-col">
          <span className="text-[0.6875rem] font-bold text-text">{veiculo.tipo}</span>
          <span className="text-[0.625rem] text-text-ter">{veiculo.descricao}</span>
        </div>
        {reservas.length > 0 && (
          <span className="ml-auto rounded-full bg-accent-soft px-2 py-0.5 text-[0.5625rem] font-bold text-accent">
            +{reservas.length} reserva{reservas.length > 1 ? 's' : ''}
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   8) LEGENDA
   ============================================================ */

export function Legenda() {
  const limites = useLimitesSulco();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-border-sub bg-subcard px-3 py-2 text-[0.625rem]">
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.bom.stroke, backgroundColor: PALETA_SUAVE.bom.fill }} />
        <span className="text-text-sec">Bom (≥{limites.atencao}mm)</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.atencao.stroke, backgroundColor: PALETA_SUAVE.atencao.fill }} />
        <span className="text-text-sec">Atenção ({limites.critico}-{limites.atencao}mm)</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.critico.stroke, backgroundColor: PALETA_SUAVE.critico.fill }} />
        <span className="text-text-sec">Crítico (&lt;{limites.critico}mm)</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE['sem-dado'].stroke, backgroundColor: PALETA_SUAVE['sem-dado'].fill }} />
        <span className="text-text-sec">Sem sulco</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border border-dashed border-border opacity-60" />
        <span className="text-text-sec">Vazio</span>
      </span>
    </div>
  );
}
