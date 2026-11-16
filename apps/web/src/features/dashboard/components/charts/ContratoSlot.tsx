import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { useContratosDashboard } from '../../hooks/useContratosDashboard';
import { useFilterStore } from '@/stores/filter-store';
import {
  CLASSES,
  CORES_CLASSE,
  LABELS_CLASSE,
  LEGENDAS_CLASSE,
  type Classe,
} from '@/lib/classes-config';
import { tooltipPadrao } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

ChartJS.register(ArcElement, Tooltip, ChartDataLabels);

/* ---------- HEATMAP ---------- */
function HeatmapContratos({
  linhas,
}: {
  linhas: Array<{ contrato: string; classes: Record<Classe, number>; total: number }>;
}) {
  const maxCell = Math.max(
    1,
    ...linhas.map((l) => Math.max(...CLASSES.map((c) => l.classes[c]))),
  );

  return (
    <div
      className="grid items-center gap-1"
      style={{
        gridTemplateColumns: `minmax(70px, 90px) repeat(5, 1fr) 60px`,
      }}
    >
      <div className="text-[0.59375rem] font-bold uppercase tracking-[0.06em] text-text-ter">
        Contrato
      </div>
      {CLASSES.map((c) => (
        <div
          key={c}
          className="text-center text-[0.59375rem] font-bold uppercase tracking-[0.06em] text-text-ter"
        >
          {LABELS_CLASSE[c]}
        </div>
      ))}
      <div className="text-center text-[0.59375rem] font-bold uppercase tracking-[0.06em] text-text-ter">
        Total
      </div>

      {linhas.map((linha) => (
        <>
          <div
            key={`l-${linha.contrato}`}
            className="truncate text-[0.75rem] font-semibold text-text"
          >
            {linha.contrato}
          </div>
          {CLASSES.map((c) => {
            const v = linha.classes[c];
            const intensidade = 0.25 + (v / maxCell) * 0.7;
            const textoCor =
              c === 'A' || c === 'B' || c === 'C' ? '#0A0C12' : '#FFFFFF';
            return (
              <div
                key={`${linha.contrato}-${c}`}
                className={cn(
                  'flex h-8 items-center justify-center rounded-sm text-[0.78125rem] font-bold transition',
                  v === 0 && 'bg-subcard text-text-ter opacity-40',
                )}
                style={
                  v === 0
                    ? undefined
                    : {
                        backgroundColor: `color-mix(in srgb, var(--color-${c.toLowerCase()}) ${intensidade * 100}%, transparent)`,
                        color: textoCor,
                      }
                }
              >
                {v === 0 ? '—' : v}
              </div>
            );
          })}
          <div className="flex h-8 items-center justify-center rounded-sm border border-border bg-subcard text-[0.8125rem] font-bold text-text">
            {linha.total}
          </div>
        </>
      ))}
    </div>
  );
}

/* ---------- DONUT ---------- */
function DonutContrato({
  contrato,
  classes,
}: {
  contrato: string;
  classes: Record<Classe, number>;
}) {
  const total = CLASSES.reduce((s, c) => s + classes[c], 0);

  const data = {
    labels: CLASSES.map((c) => LABELS_CLASSE[c]),
    datasets: [
      {
        data: CLASSES.map((c) => classes[c]),
        backgroundColor: CLASSES.map((c) => CORES_CLASSE[c]),
        borderColor: 'transparent',
        borderWidth: 0,
        spacing: 2,
        hoverOffset: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '72%',
    animation: { duration: 600 },
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
      tooltip: {
        ...tooltipPadrao(),
        callbacks: {
          label: (ctx: any) => {
            const pct = total ? Math.round((ctx.parsed / total) * 100) : 0;
            return `${ctx.label}: ${ctx.parsed} (${pct}%)`;
          },
        },
      },
    },
  };

  return (
    <>
      <h2 className="mb-4 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
        {contrato} — distribuição por classe
      </h2>

      <div className="grid items-center gap-5 pt-2" style={{ gridTemplateColumns: 'minmax(200px, 260px) 1fr' }}>
        <div className="relative mx-auto aspect-square w-full max-w-[260px]">
          <Doughnut data={data} options={options} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5">
            <span className="text-[2rem] font-bold leading-none text-text">{total}</span>
            <span className="text-[0.625rem] uppercase tracking-[0.08em] text-text-ter">ativos</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          {CLASSES.map((c) => {
            const v = classes[c];
            const pct = total ? Math.round((v / total) * 100) : 0;
            return (
              <div key={c} className="grid items-center gap-3 py-0.5" style={{ gridTemplateColumns: '24px 1fr 60px 44px' }}>
                <div
                  className="flex h-6 w-6 items-center justify-center rounded-sm text-[0.625rem] font-bold text-white"
                  style={{
                    backgroundColor: CORES_CLASSE[c],
                    color: c === 'B' || c === 'C' ? '#0A0C12' : '#FFFFFF',
                  }}
                >
                  {LABELS_CLASSE[c]}
                </div>
                <div className="min-w-0 overflow-hidden rounded bg-border-sub h-1.5">
                  <span
                    className="block h-full rounded"
                    style={{ width: `${pct}%`, backgroundColor: CORES_CLASSE[c] }}
                  />
                </div>
                <span className="text-right text-[0.8125rem] font-bold text-text">{v}</span>
                <span className="text-right text-[0.6875rem] font-semibold text-text-ter">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-3 border-t border-border-sub pt-4">
        {CLASSES.map((c) => (
          <span key={c} className="inline-flex items-center gap-1.5 text-[0.6875rem] text-text-sec">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: CORES_CLASSE[c] }}
            />
            {LEGENDAS_CLASSE[c]}
          </span>
        ))}
      </div>
    </>
  );
}

/* ---------- SLOT ---------- */
export function ContratoSlot() {
  const { data, isLoading } = useContratosDashboard();
  const contrato = useFilterStore((s) => s.contrato);

  if (isLoading && !data) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border border-border bg-card p-4 text-sm text-text-ter">
        Carregando...
      </div>
    );
  }

  const usandoHeatmap = contrato === 'todos';

  if (usandoHeatmap) {
    return (
      <div className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-4 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
          Distribuição por contrato
        </h2>
        {data?.itens.length === 0 ? (
          <p className="py-6 text-center text-xs text-text-ter">Sem dados</p>
        ) : (
          <HeatmapContratos linhas={data?.itens ?? []} />
        )}
      </div>
    );
  }

  const linha = data?.itens.find((l) => l.contrato === contrato);

  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
      {linha ? (
        <DonutContrato contrato={contrato} classes={linha.classes} />
      ) : (
        <p className="py-6 text-center text-xs text-text-ter">Contrato não encontrado</p>
      )}
    </div>
  );
}