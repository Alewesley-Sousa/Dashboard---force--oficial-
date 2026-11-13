import { useState } from 'react';
import { type EixoParseado, PALETA_SUAVE, type Pneu } from './tipos';
import { useLimitesSulco } from '@/features/configuracoes/hooks/useConfiguracoes';
import { calcularSaude, codigoCurto, paletaSaude, posicaoRodagem, tooltipPneu } from './dados';

/* ============================================================
   6) COMPONENTES VISUAIS DO SVG
   ============================================================ */

export function RotuloEixo({
  x,
  y,
  eixo,
}: {
  x: number;
  y: number;
  eixo: EixoParseado;
}) {
  const tipoLabel =
    eixo.tipo === 'direcao'
      ? 'direção'
      : eixo.tipo === 'tracao'
        ? 'tração'
        : eixo.tipo === 'implemento'
          ? 'implemento'
          : '';

  return (
    <g pointerEvents="none">
      <text
        x={x}
        y={y}
        textAnchor="middle"
        fontSize={10}
        fontWeight={600}
        fill="var(--color-text-sec)"
        letterSpacing={0.5}
      >
        {eixo.rotulo}
      </text>
      {tipoLabel && (
        <text
          x={x}
          y={y + 11}
          textAnchor="middle"
          fontSize={8}
          fill="var(--color-text-ter)"
          letterSpacing={0.3}
        >
          {tipoLabel}
        </text>
      )}
    </g>
  );
}

export function PneuDesenhado({
  x,
  y,
  pneu,
  w = 32,
  h = 50,
}: {
  x: number;
  y: number;
  pneu: Pneu;
  w?: number;
  h?: number;
}) {
  const limites = useLimitesSulco();
  const saude = calcularSaude(pneu.sulco_atual, limites);
  const paleta = paletaSaude(saude);
  const [hovered, setHovered] = useState(false);

  return (
    <g
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ cursor: 'pointer' }}
    >
      <title>{tooltipPneu(pneu)}</title>

      <rect
        x={x + 1}
        y={y + 2}
        width={w}
        height={h}
        rx={7}
        fill="rgba(0,0,0,0.06)"
      />

      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill={paleta.fill}
        stroke={paleta.stroke}
        strokeWidth={hovered ? 2 : 1.5}
        style={{
          transition: 'all 0.18s ease',
          transformOrigin: `${x + w / 2}px ${y + h / 2}px`,
          transform: hovered ? 'scale(1.04)' : 'scale(1)',
          filter: hovered ? `drop-shadow(0 3px 6px ${paleta.tint})` : undefined,
        }}
      />

      <line x1={x + 5} y1={y + h * 0.28} x2={x + w - 5} y2={y + h * 0.28} stroke={paleta.stroke} strokeWidth={0.6} opacity={0.28} />
      <line x1={x + 5} y1={y + h * 0.5} x2={x + w - 5} y2={y + h * 0.5} stroke={paleta.stroke} strokeWidth={0.6} opacity={0.28} />
      <line x1={x + 5} y1={y + h * 0.72} x2={x + w - 5} y2={y + h * 0.72} stroke={paleta.stroke} strokeWidth={0.6} opacity={0.28} />

      <text
        x={x + w / 2}
        y={y + h / 2 - 3}
        textAnchor="middle"
        fontSize={9}
        fontWeight={700}
        fill={paleta.text}
        pointerEvents="none"
      >
        {codigoCurto(pneu.codigo)}
      </text>

      {pneu.sulco_atual && (
        <text
          x={x + w / 2}
          y={y + h / 2 + 8}
          textAnchor="middle"
          fontSize={8}
          fontWeight={500}
          fill={paleta.text}
          opacity={0.85}
          pointerEvents="none"
        >
          {pneu.sulco_atual}mm
        </text>
      )}

      {saude === 'critico' && (
        <circle cx={x + w - 4} cy={y + 4} r={2.4} fill={paleta.stroke} opacity={0.9} />
      )}
    </g>
  );
}

export function SlotVazio({
  x,
  y,
  w = 32,
  h = 50,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
}) {
  return (
    <g pointerEvents="none">
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill="var(--color-subcard)"
        stroke="var(--color-border)"
        strokeWidth={1}
        strokeDasharray="3 3"
        opacity={0.6}
      />
      <text
        x={x + w / 2}
        y={y + h / 2 + 3}
        textAnchor="middle"
        fontSize={8}
        fill="var(--color-text-ter)"
        opacity={0.7}
      >
        vazio
      </text>
    </g>
  );
}

export function RodaLado({
  x,
  y,
  pneus,
  w = 32,
  h = 50,
  espacamento = 4,
}: {
  x: number;
  y: number;
  pneus: Pneu[];
  w?: number;
  h?: number;
  espacamento?: number;
}) {
  if (pneus.length === 0) {
    return <SlotVazio x={x} y={y} w={w} h={h} />;
  }

  const ordenados = [...pneus].sort((a, b) => {
    const pa = posicaoRodagem(a);
    const pb = posicaoRodagem(b);
    if (pa === pb) return 0;
    if (pa === 'interno') return -1;
    if (pa === 'externo') return 1;
    return 0;
  });

  return (
    <g>
      {ordenados.map((p, i) => (
        <PneuDesenhado
          key={p.id}
          x={x + i * (w + espacamento)}
          y={y}
          pneu={p}
          w={w}
          h={h}
        />
      ))}
    </g>
  );
}

export function EixoVisual({
  y,
  eixo,
  centroX,
  pneuW,
  pneuH,
}: {
  y: number;
  eixo: EixoParseado;
  centroX: number;
  pneuW: number;
  pneuH: number;
}) {
  const qtdEsq = Math.max(eixo.pneusEsq.length, 1);
  const qtdDir = Math.max(eixo.pneusDir.length, 1);
  const gap = 4;

  const larguraLadoEsq = qtdEsq * pneuW + (qtdEsq - 1) * gap;
  const larguraLadoDir = qtdDir * pneuW + (qtdDir - 1) * gap;
  const gapCentral = 26;

  const xEsqInterno = centroX - gapCentral - pneuW;
  const xDirInterno = centroX + gapCentral;

  const linhaX1 = xEsqInterno - larguraLadoEsq + pneuW - 6;
  const linhaX2 = xDirInterno + larguraLadoDir - pneuW + 6;

  const corLinhaEixo =
    eixo.tipo === 'direcao'
      ? 'rgba(4, 75, 217, 0.55)'
      : eixo.tipo === 'tracao'
        ? 'rgba(90, 98, 112, 0.45)'
        : 'rgba(152, 160, 174, 0.40)';

  const limites = useLimitesSulco();
  const todasSaude = [...eixo.pneusEsq, ...eixo.pneusDir].map((p) =>
    calcularSaude(p.sulco_atual, limites),
  );
  const temCritico = todasSaude.includes('critico');
  const temAtencao = todasSaude.includes('atencao');
  const corBolinha = temCritico
    ? PALETA_SUAVE.critico.stroke
    : temAtencao
      ? PALETA_SUAVE.atencao.stroke
      : PALETA_SUAVE.bom.stroke;

  return (
    <g>
      <line
        x1={linhaX1}
        y1={y + pneuH / 2}
        x2={linhaX2}
        y2={y + pneuH / 2}
        stroke={corLinhaEixo}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <circle cx={linhaX1} cy={y + pneuH / 2} r={3.5} fill={corLinhaEixo} opacity={0.7} />
      <circle cx={linhaX2} cy={y + pneuH / 2} r={3.5} fill={corLinhaEixo} opacity={0.7} />

      <RodaLado
        x={xEsqInterno - larguraLadoEsq + pneuW}
        y={y}
        pneus={eixo.pneusEsq}
        w={pneuW}
        h={pneuH}
        espacamento={gap}
      />
      <RodaLado
        x={xDirInterno}
        y={y}
        pneus={eixo.pneusDir}
        w={pneuW}
        h={pneuH}
        espacamento={gap}
      />

      <RotuloEixo x={centroX} y={y - 14} eixo={eixo} />

      <circle
        cx={centroX - 44}
        cy={y - 17}
        r={3.5}
        fill={corBolinha}
        stroke="var(--color-card)"
        strokeWidth={1.5}
      />
    </g>
  );
}

export function Cabine({ centroX, y }: { centroX: number; y: number }) {
  const w = 140 * 0.55;
  const h = 76;

  return (
    <g>
      <rect x={centroX - w / 2} y={y} width={w} height={h} rx={12} fill="var(--color-card)" stroke="var(--color-border)" strokeWidth={1.5} />

      <rect x={centroX - w / 2 + 14} y={y + 12} width={w - 28} height={20} rx={4} fill="rgba(4, 75, 217, 0.08)" stroke="rgba(4, 75, 217, 0.35)" strokeWidth={1} />
      <line x1={centroX} y1={y + 12} x2={centroX} y2={y + 32} stroke="rgba(4, 75, 217, 0.35)" strokeWidth={0.8} />

      <rect x={centroX - w / 2 - 8} y={y + 24} width={6} height={12} rx={2} fill="var(--color-text-ter)" opacity={0.6} />
      <rect x={centroX + w / 2 + 2} y={y + 24} width={6} height={12} rx={2} fill="var(--color-text-ter)" opacity={0.6} />

      <circle cx={centroX - w / 2 + 14} cy={y + h - 14} r={3.5} fill="rgba(224, 195, 65, 0.55)" stroke="rgba(224, 195, 65, 0.85)" strokeWidth={0.8} />
      <circle cx={centroX + w / 2 - 14} cy={y + h - 14} r={3.5} fill="rgba(224, 195, 65, 0.55)" stroke="rgba(224, 195, 65, 0.85)" strokeWidth={0.8} />

      <line x1={centroX - w / 2 + 26} y1={y + h - 18} x2={centroX + w / 2 - 26} y2={y + h - 18} stroke="var(--color-border)" strokeWidth={1.5} />

      <text x={centroX} y={y - 8} textAnchor="middle" fontSize={9} fontWeight={600} fill="var(--color-text-ter)" letterSpacing={2}>
        FRENTE
      </text>
    </g>
  );
}

export function Chassi({
  centroX,
  yInicio,
  yFim,
}: {
  centroX: number;
  yInicio: number;
  yFim: number;
}) {
  return (
    <line x1={centroX} y1={yInicio} x2={centroX} y2={yFim} stroke="var(--color-border)" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.5} />
  );
}

/* ============================================================
   PNEU REALISTA (reserva / estepe)
   ============================================================ */

export function PneuRealista({ pneu, size = 80 }: { pneu: Pneu; size?: number }) {
  const limites = useLimitesSulco();
  const saude = calcularSaude(pneu.sulco_atual, limites);
  const paleta = paletaSaude(saude);
  const [hovered, setHovered] = useState(false);

  const r = size / 2;
  const cx = r;
  const cy = r;

  const rExterno = r * 0.94;
  const rBanda = r * 0.72;
  const rAro = r * 0.52;
  const rCubo = r * 0.16;
  const qtdRaios = 5;

  return (
    <div
      className="group flex flex-col items-center gap-1"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={tooltipPneu(pneu)}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{
          transition: 'transform 0.2s ease',
          transform: hovered ? 'scale(1.05)' : 'scale(1)',
          filter: hovered ? `drop-shadow(0 4px 10px ${paleta.tint})` : undefined,
        }}
      >
        <ellipse cx={cx} cy={size - 3} rx={rExterno * 0.7} ry={3} fill="rgba(0,0,0,0.12)" />

        <circle cx={cx} cy={cy} r={rExterno} fill="#1F2937" stroke="#111827" strokeWidth={1} />

        <circle cx={cx} cy={cy} r={rBanda} fill="none" stroke={paleta.stroke} strokeWidth={r * 0.18} opacity={0.85} />

        {Array.from({ length: 24 }).map((_, i) => {
          const ang = (i / 24) * Math.PI * 2;
          const x1 = cx + Math.cos(ang) * (rBanda - r * 0.06);
          const y1 = cy + Math.sin(ang) * (rBanda - r * 0.06);
          const x2 = cx + Math.cos(ang) * (rBanda + r * 0.06);
          const y2 = cy + Math.sin(ang) * (rBanda + r * 0.06);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#0F172A" strokeWidth={1} opacity={0.6} />;
        })}

        <circle cx={cx} cy={cy} r={rAro} fill="#E5E7EB" stroke="#9CA3AF" strokeWidth={1} />

        {Array.from({ length: qtdRaios }).map((_, i) => {
          const ang = (i / qtdRaios) * Math.PI * 2 - Math.PI / 2;
          const x1 = cx + Math.cos(ang) * rCubo;
          const y1 = cy + Math.sin(ang) * rCubo;
          const x2 = cx + Math.cos(ang) * (rAro - 1);
          const y2 = cy + Math.sin(ang) * (rAro - 1);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#6B7280" strokeWidth={2} strokeLinecap="round" />;
        })}

        <circle cx={cx} cy={cy} r={rCubo} fill="#4B5563" stroke="#374151" strokeWidth={1} />

        {saude === 'critico' && (
          <circle cx={size - 8} cy={8} r={4} fill={paleta.stroke} stroke="#FFFFFF" strokeWidth={1.5} />
        )}
      </svg>

      <div className="flex flex-col items-center">
        <span className="text-[0.6875rem] font-bold text-text">{pneu.codigo}</span>
        {pneu.sulco_atual && (
          <span className="text-[0.5625rem] font-medium" style={{ color: paleta.text }}>
            {pneu.sulco_atual}mm
          </span>
        )}
      </div>
    </div>
  );
}
