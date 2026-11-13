import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, AlertTriangle, CheckCircle2, Circle, Info } from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { type Props, type RespostaLista } from './esquema-pneus/tipos';
import { agruparPneus, detectarVeiculo } from './esquema-pneus/dados';
import { Cabine, Chassi, EixoVisual, PneuRealista } from './esquema-pneus/desenho';
import { Legenda, PainelEstatisticas } from './esquema-pneus/paineis';
import { ControlesZoom } from './esquema-pneus/controles-zoom';
import { useZoomPan } from './esquema-pneus/use-zoom-pan';

/* ============================================================
   11) COMPONENTE PRINCIPAL
   ============================================================ */

export function EsquemaPneus({ ativoCodigo, aberto, onFechar }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['pneus-por-ativo', ativoCodigo],
    queryFn: () =>
      apiFetch<RespostaLista>('/pneus', {
        query: { ativo: ativoCodigo, pageSize: 500 },
      }),
    enabled: aberto,
    staleTime: 10_000,
  });

  const pneus = data?.items ?? [];
  const agrupamento = useMemo(() => agruparPneus(pneus), [pneus]);
  const veiculo = useMemo(
    () => detectarVeiculo(agrupamento.eixos.length),
    [agrupamento.eixos.length],
  );

  const zoomPan = useZoomPan(aberto);

  // Dimensões
  const PNEU_W = 32;
  const PNEU_H = 50;
  const GAP_EIXO = 30;
  const EIXO_H = PNEU_H + GAP_EIXO;
  const CABINE_H = 86;
  const SVG_W = 300;
  const qtdEixos = Math.max(agrupamento.eixos.length, 1);
  const SVG_H = CABINE_H + qtdEixos * EIXO_H + 30;
  const CENTRO_X = SVG_W / 2;

  const transformStyle = {
    transform: `translate(${zoomPan.pan.x}px, ${zoomPan.pan.y}px) scale(${zoomPan.zoom})`,
    transformOrigin: 'center center',
    transition: zoomPan.arrastando ? 'none' : 'transform 0.2s ease',
    cursor: zoomPan.arrastando ? 'grabbing' : 'grab',
  };

  return (
    <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-border px-5 py-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-text">
            Esquema de pneus — {ativoCodigo}
          </h2>
          <p className="mt-0.5 text-[0.6875rem] text-text-sec">
            {agrupamento.totalPneus} pneu
            {agrupamento.totalPneus !== 1 ? 's' : ''} · vista de cima ·{' '}
            <span className="font-semibold text-text">{veiculo.tipo}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && (
          <div className="p-10 text-center text-sm text-text-ter">Carregando...</div>
        )}

        {!isLoading && pneus.length === 0 && (
          <div className="p-10 text-center text-sm text-text-ter">
            <AlertTriangle size={32} className="mx-auto mb-2 opacity-30" />
            Nenhum pneu cadastrado neste ativo ainda.
          </div>
        )}

        {!isLoading && pneus.length > 0 && (
          <div className="flex flex-col gap-4">
            <PainelEstatisticas agrupamento={agrupamento} veiculo={veiculo} />

            <Legenda />

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[0.625rem] text-text-ter">
                <Info size={11} />
                Arraste para navegar · Ctrl+scroll para zoom
              </span>
              <ControlesZoom
                zoom={zoomPan.zoom}
                onZoomIn={zoomPan.zoomIn}
                onZoomOut={zoomPan.zoomOut}
                onReset={zoomPan.reset}
              />
            </div>

            <div
              ref={zoomPan.containerRef}
              className="relative flex items-center justify-center overflow-hidden rounded-lg border border-border-sub bg-gradient-to-b from-subcard to-card p-4"
              onMouseDown={zoomPan.onMouseDown}
              onMouseMove={zoomPan.onMouseMove}
              onMouseUp={zoomPan.onMouseUp}
              onMouseLeave={zoomPan.onMouseUp}
              style={{ minHeight: 200 }}
            >
              <div style={transformStyle}>
                <svg
                  viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                  width={SVG_W}
                  height={SVG_H}
                  className="block"
                  style={{ filter: 'drop-shadow(0 6px 20px rgba(0,0,0,0.08))' }}
                >
                  <Chassi centroX={CENTRO_X} yInicio={CABINE_H - 4} yFim={SVG_H - 12} />
                  <Cabine centroX={CENTRO_X} y={0} />
                  {agrupamento.eixos.map((eixo, i) => (
                    <EixoVisual
                      key={eixo.rotulo}
                      y={CABINE_H + 6 + i * EIXO_H}
                      eixo={eixo}
                      centroX={CENTRO_X}
                      pneuW={PNEU_W}
                      pneuH={PNEU_H}
                    />
                  ))}
                  <text x={CENTRO_X} y={SVG_H - 4} textAnchor="middle" fontSize={8} fill="var(--color-text-ter)" letterSpacing={1.5}>
                    TRASEIRA
                  </text>
                </svg>
              </div>
            </div>

            {agrupamento.reservas.length > 0 && (
              <div className="rounded-lg border border-border-sub bg-subcard p-3">
                <div className="mb-3 flex items-center gap-1.5">
                  <Circle size={10} className="fill-current text-text-ter" />
                  <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                    Reserva / Estoque
                  </span>
                  <span className="rounded-full bg-border px-1.5 py-0.5 text-[0.5625rem] font-bold text-text-sec">
                    {agrupamento.reservas.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-4">
                  {agrupamento.reservas.map((p) => (
                    <PneuRealista key={p.id} pneu={p} size={72} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[0.625rem] text-text-ter">
        <span className="flex items-center gap-1">
          <CheckCircle2 size={10} className="text-a" />
          Passe o mouse em cada pneu para ver detalhes completos
        </span>
        <span>
          {veiculo.eixos} eixo{veiculo.eixos !== 1 ? 's' : ''}
        </span>
      </div>
    </AnimatedModal>
  );
}
