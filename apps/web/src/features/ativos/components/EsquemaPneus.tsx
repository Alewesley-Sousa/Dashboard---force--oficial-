import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Circle,
  Truck,
  Info,
} from 'lucide-react';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import { AnimatedModal } from '@/components/ui/AnimatedModal';

/* ============================================================
   1) TIPOS E CONSTANTES
   ============================================================ */

type Pneu = {
  id: number;
  codigo: string;
  eixo: string | null;
  lado: string | null;
  posicao: string | null;
  marca: string | null;
  medida: string | null;
  sulco_atual: string | null;
  dot: string | null;
  data_instalacao: string | null;
  km_instalacao: number | null;
  observacoes: string | null;
};

type RespostaLista = {
  items: Pneu[];
  total: number;
};

type Props = {
  ativoCodigo: string;
  aberto: boolean;
  onFechar: () => void;
};

type SaudePneu = 'critico' | 'atencao' | 'bom' | 'sem-dado';

type EixoParseado = {
  ordem: number;
  rotulo: string;
  tipo: 'direcao' | 'tracao' | 'implemento' | 'reserva' | 'desconhecido';
  pneusEsq: Pneu[];
  pneusDir: Pneu[];
  rodagem: 'simples' | 'dupla';
};

type VeiculoInfo = {
  tipo: string;
  eixos: number;
  descricao: string;
};

/**
 * Paleta suave — todos os tons com opacidade baixa.
 */
const PALETA_SUAVE: Record<
  SaudePneu,
  { stroke: string; fill: string; text: string; tint: string }
> = {
  critico: {
    stroke: '#B85450',
    fill: 'rgba(184, 84, 80, 0.12)',
    text: '#8B3A37',
    tint: 'rgba(184, 84, 80, 0.06)',
  },
  atencao: {
    stroke: '#B89040',
    fill: 'rgba(184, 144, 64, 0.14)',
    text: '#8F6D2E',
    tint: 'rgba(184, 144, 64, 0.06)',
  },
  bom: {
    stroke: '#4A9E72',
    fill: 'rgba(74, 158, 114, 0.14)',
    text: '#376F51',
    tint: 'rgba(74, 158, 114, 0.06)',
  },
  'sem-dado': {
    stroke: '#9CA3AF',
    fill: 'rgba(156, 163, 175, 0.10)',
    text: '#6B7280',
    tint: 'rgba(156, 163, 175, 0.05)',
  },
};

/* ============================================================
   2) HELPERS DE PARSING
   ============================================================ */

function extrairNumeroEixo(texto: string | null | undefined): number | null {
  if (!texto) return null;
  const match = texto.match(/(\d+)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) ? n : null;
}

function normalizarRotuloEixo(eixo: string | null): string {
  const texto = (eixo ?? '').trim();
  if (!texto) return 'Sem eixo';
  const lower = texto.toLowerCase();
  if (lower === 'estepe' || lower === 'estoque' || lower === 'reserva') {
    return 'Reserva';
  }
  const numero = extrairNumeroEixo(texto);
  if (numero !== null) return `EIXO ${numero}`;
  return texto;
}

function classificarLado(lado: string | null): 'esq' | 'dir' | 'reserva' {
  if (!lado) return 'reserva';
  const l = lado.toLowerCase().trim();
  if (!l) return 'reserva';
  if (l.includes('esq') || l.includes('motorista')) return 'esq';
  if (l.includes('dir') || l.includes('passageiro')) return 'dir';
  return 'reserva';
}

function posicaoRodagem(p: Pneu): 'interno' | 'externo' | null {
  const lado = (p.lado ?? '').toLowerCase();
  if (lado.includes('interno')) return 'interno';
  if (lado.includes('externo')) return 'externo';
  return null;
}

function classificarTipoEixo(
  numeroEixo: number,
  totalEixos: number,
): EixoParseado['tipo'] {
  if (numeroEixo === 1) return 'direcao';
  if (numeroEixo === totalEixos) return 'implemento';
  return 'tracao';
}

/* ============================================================
   3) MÉTRICAS POR PNEU
   ============================================================ */

function calcularSaude(sulcoStr: string | null): SaudePneu {
  if (!sulcoStr) return 'sem-dado';
  const sulco = Number.parseFloat(sulcoStr);
  if (!Number.isFinite(sulco)) return 'sem-dado';
  if (sulco < 3) return 'critico';
  if (sulco < 6) return 'atencao';
  return 'bom';
}

function paletaSaude(s: SaudePneu) {
  return PALETA_SUAVE[s];
}

function codigoCurto(codigo: string): string {
  const semPrefixo = codigo.replace(/^P0*/i, '');
  return semPrefixo ? `P${semPrefixo}` : codigo;
}

function tooltipPneu(p: Pneu): string {
  const partes: string[] = [p.codigo];
  if (p.marca) partes.push(`Marca: ${p.marca}`);
  if (p.medida) partes.push(`Medida: ${p.medida}`);
  if (p.dot) partes.push(`DOT: ${p.dot}`);
  if (p.sulco_atual) partes.push(`Sulco: ${p.sulco_atual}mm`);
  if (p.posicao) partes.push(`Posição: ${p.posicao}`);
  if (p.data_instalacao) partes.push(`Instalado em: ${p.data_instalacao}`);
  if (p.km_instalacao != null) partes.push(`Km: ${p.km_instalacao}`);
  if (p.observacoes) partes.push(`Obs: ${p.observacoes}`);
  return partes.join('\n');
}

/* ============================================================
   4) AGRUPAMENTO
   ============================================================ */

type Agrupamento = {
  eixos: EixoParseado[];
  reservas: Pneu[];
  eixosComAlerta: number;
  eixosComPneuCritico: number;
  totalPneus: number;
  mediaSulco: number | null;
};

function agruparPneus(pneus: Pneu[]): Agrupamento {
  const mapaEixos = new Map<
    string,
    { numero: number; esq: Pneu[]; dir: Pneu[]; reservas: Pneu[] }
  >();

  const reservasGlobais: Pneu[] = [];
  let somaSulcos = 0;
  let totalComSulco = 0;

  for (const p of pneus) {
    const rotulo = normalizarRotuloEixo(p.eixo);
    const lado = classificarLado(p.lado);
    const num = extrairNumeroEixo(p.eixo);

    if (rotulo === 'Reserva' || num === null) {
      reservasGlobais.push(p);
      continue;
    }

    const chave = `EIXO ${num}`;
    if (!mapaEixos.has(chave)) {
      mapaEixos.set(chave, { numero: num, esq: [], dir: [], reservas: [] });
    }
    const grupo = mapaEixos.get(chave)!;

    if (lado === 'esq') grupo.esq.push(p);
    else if (lado === 'dir') grupo.dir.push(p);
    else grupo.reservas.push(p);

    const sulco = Number.parseFloat(p.sulco_atual ?? '');
    if (Number.isFinite(sulco)) {
      somaSulcos += sulco;
      totalComSulco++;
    }
  }

  const totalEixos = mapaEixos.size;
  const eixos: EixoParseado[] = [];
  let eixosComAlerta = 0;
  let eixosComPneuCritico = 0;

  Array.from(mapaEixos.values())
    .sort((a, b) => a.numero - b.numero)
    .forEach((g) => {
      const todos = [...g.esq, ...g.dir, ...g.reservas];
      const rodagem: 'simples' | 'dupla' =
        g.esq.length > 1 || g.dir.length > 1 ? 'dupla' : 'simples';

      const saudePneus = todos.map((p) => calcularSaude(p.sulco_atual));
      const temCritico = saudePneus.some((s) => s === 'critico');
      const temAtencao = saudePneus.some((s) => s === 'atencao');
      if (temCritico) eixosComPneuCritico++;
      if (temAtencao || temCritico) eixosComAlerta++;

      eixos.push({
        ordem: g.numero,
        rotulo: `EIXO ${g.numero}`,
        tipo: classificarTipoEixo(g.numero, totalEixos),
        pneusEsq: g.esq,
        pneusDir: g.dir,
        rodagem,
      });
    });

  return {
    eixos,
    reservas: reservasGlobais,
    eixosComAlerta,
    eixosComPneuCritico,
    totalPneus: pneus.length,
    mediaSulco:
      totalComSulco > 0
        ? Math.round((somaSulcos / totalComSulco) * 10) / 10
        : null,
  };
}

/* ============================================================
   5) DETECÇÃO DE VEÍCULO
   ============================================================ */

function detectarVeiculo(totalEixos: number): VeiculoInfo {
  if (totalEixos === 0)
    return { tipo: 'Sem eixos', eixos: 0, descricao: 'Nenhum eixo identificado' };
  if (totalEixos === 2)
    return { tipo: 'Cavalo mecânico', eixos: 2, descricao: '2 eixos — direção + tração' };
  if (totalEixos === 3)
    return { tipo: 'Truck', eixos: 3, descricao: '3 eixos — direção + 2 de tração' };
  if (totalEixos === 4)
    return { tipo: 'Carreta / Bitrem', eixos: 4, descricao: '4 eixos — configuração pesada' };
  if (totalEixos === 5)
    return { tipo: 'Bitrem / Rodotrem', eixos: 5, descricao: '5 eixos — configuração especial' };
  return {
    tipo: `${totalEixos} eixos`,
    eixos: totalEixos,
    descricao: 'Configuração personalizada',
  };
}

/* ============================================================
   6) COMPONENTES VISUAIS DO SVG
   ============================================================ */

function RotuloEixo({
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

function PneuDesenhado({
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
  const saude = calcularSaude(pneu.sulco_atual);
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

function SlotVazio({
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

function RodaLado({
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

function EixoVisual({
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

  const todasSaude = [...eixo.pneusEsq, ...eixo.pneusDir].map((p) =>
    calcularSaude(p.sulco_atual),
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

function Cabine({ centroX, y }: { centroX: number; y: number }) {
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

function Chassi({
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

function PneuRealista({ pneu, size = 80 }: { pneu: Pneu; size?: number }) {
  const saude = calcularSaude(pneu.sulco_atual);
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
        <span className="text-[11px] font-bold text-text">{pneu.codigo}</span>
        {pneu.sulco_atual && (
          <span className="text-[9px] font-medium" style={{ color: paleta.text }}>
            {pneu.sulco_atual}mm
          </span>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   7) PAINEL DE ESTATÍSTICAS
   ============================================================ */

function PainelEstatisticas({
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
        <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-text-ter">Pneus</span>
        <span className="mt-0.5 text-lg font-bold leading-none text-text">{totalPneus}</span>
      </div>
      <div className="flex flex-col rounded-lg border border-border-sub bg-subcard p-2.5">
        <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-text-ter">Eixos</span>
        <span className="mt-0.5 text-lg font-bold leading-none text-text">{eixos.length}</span>
      </div>
      <div className="flex flex-col rounded-lg border border-border-sub bg-subcard p-2.5">
        <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-text-ter">Sulco médio</span>
        <span className={cn('mt-0.5 text-lg font-bold leading-none', mediaSulco == null ? 'text-text-ter' : mediaSulco < 3 ? 'text-d' : mediaSulco < 6 ? 'text-c' : 'text-a')}>
          {mediaSulco != null ? `${mediaSulco}mm` : '—'}
        </span>
      </div>
      <div className={cn('flex flex-col rounded-lg border p-2.5', eixosComPneuCritico > 0 ? 'border-d/30 bg-d/5' : eixosComAlerta > 0 ? 'border-c/30 bg-c/5' : 'border-a/30 bg-a/5')}>
        <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-text-ter">Alertas</span>
        <span className={cn('mt-0.5 text-lg font-bold leading-none', eixosComPneuCritico > 0 ? 'text-d' : eixosComAlerta > 0 ? 'text-c' : 'text-a')}>
          {eixosComPneuCritico > 0 ? `${eixosComPneuCritico} crítico${eixosComPneuCritico > 1 ? 's' : ''}` : eixosComAlerta > 0 ? `${eixosComAlerta} atenção` : 'OK'}
        </span>
      </div>
      <div className="col-span-2 flex items-center gap-2 rounded-lg border border-border-sub bg-subcard p-2.5 sm:col-span-4">
        <Truck size={16} className="shrink-0 text-accent opacity-70" />
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-text">{veiculo.tipo}</span>
          <span className="text-[10px] text-text-ter">{veiculo.descricao}</span>
        </div>
        {reservas.length > 0 && (
          <span className="ml-auto rounded-full bg-accent-soft px-2 py-0.5 text-[9px] font-bold text-accent">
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

function Legenda() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 rounded-lg border border-border-sub bg-subcard px-3 py-2 text-[10px]">
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.bom.stroke, backgroundColor: PALETA_SUAVE.bom.fill }} />
        <span className="text-text-sec">Bom (≥6mm)</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.atencao.stroke, backgroundColor: PALETA_SUAVE.atencao.fill }} />
        <span className="text-text-sec">Atenção (3-6mm)</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-3 rounded-sm border" style={{ borderColor: PALETA_SUAVE.critico.stroke, backgroundColor: PALETA_SUAVE.critico.fill }} />
        <span className="text-text-sec">Crítico (&lt;3mm)</span>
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

/* ============================================================
   9) CONTROLES DE ZOOM
   ============================================================ */

function ControlesZoom({
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
      <button type="button" onClick={onZoomOut} className="flex h-7 w-7 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Diminuir zoom" aria-label="Diminuir zoom">
        <ZoomOut size={14} />
      </button>
      <span className="min-w-[42px] text-center text-[10px] font-bold text-text">{Math.round(zoom * 100)}%</span>
      <button type="button" onClick={onZoomIn} className="flex h-7 w-7 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Aumentar zoom" aria-label="Aumentar zoom">
        <ZoomIn size={14} />
      </button>
      <button type="button" onClick={onReset} className="flex h-7 w-7 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Resetar zoom" aria-label="Resetar zoom">
        <RotateCcw size={14} />
      </button>
    </div>
  );
}

/* ============================================================
   10) HOOK useZoomPan
   ============================================================ */

function useZoomPan(aberto: boolean) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const refInicio = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aberto) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [aberto]);

  const zoomIn = () => setZoom((z) => Math.min(3, z + 0.15));
  const zoomOut = () => setZoom((z) => Math.max(0.4, z - 0.15));
  const reset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !aberto) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.deltaY < 0) zoomIn();
      else zoomOut();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [aberto]);

  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setArrastando(true);
    refInicio.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!arrastando || !refInicio.current) return;
    setPan({
      x: e.clientX - refInicio.current.x,
      y: e.clientY - refInicio.current.y,
    });
  };

  const onMouseUp = () => {
    setArrastando(false);
    refInicio.current = null;
  };

  return {
    zoom,
    pan,
    arrastando,
    containerRef,
    zoomIn,
    zoomOut,
    reset,
    onMouseDown,
    onMouseMove,
    onMouseUp,
  };
}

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
          <p className="mt-0.5 text-[11px] text-text-sec">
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
              <span className="flex items-center gap-1 text-[10px] text-text-ter">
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
                  <span className="text-[10px] font-bold uppercase tracking-[0.06em] text-text-ter">
                    Reserva / Estoque
                  </span>
                  <span className="rounded-full bg-border px-1.5 py-0.5 text-[9px] font-bold text-text-sec">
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
      <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[10px] text-text-ter">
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