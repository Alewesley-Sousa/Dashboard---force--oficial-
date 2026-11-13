import { useMemo, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { ArrowRightLeft } from 'lucide-react';
import { useClassesChart } from '../../hooks/useClassesChart';
import { useFilterStore } from '@/stores/filter-store';
import { CLASSES, CORES_CLASSE, LABELS_CLASSE, LEGENDAS_CLASSE } from '@/lib/classes-config';
import { corEixo, corGrade, tooltipPadrao } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, ChartDataLabels);

function useChartOptions() {
  return useMemo(
    () => ({
      indexAxis: 'y' as const,
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { right: 12 } },
      animation: { duration: 600 },
      plugins: {
        legend: { display: false },
        datalabels: {
          color: '#0A0C12',
          font: { weight: 700 as const, size: 11 },
          anchor: 'end' as const,
          align: 'end' as const,
          offset: -6,
          formatter: (v: number) => (v ? String(v) : ''),
        },
        tooltip: tooltipPadrao(),
      },
      scales: {
        x: {
          ticks: { color: corEixo(), font: { size: 10 } },
          grid: { color: corGrade() },
          beginAtZero: true,
        },
        y: {
          ticks: { color: '#04B2D9', font: { size: 10 } },
          grid: { display: false },
        },
      },
    }),
    [],
  );
}

function CartaClasses({
  titulo,
  escopo,
  dados,
  visivel,
}: {
  titulo: string;
  escopo: string;
  dados: number[];
  visivel: boolean;
}) {
  const options = useChartOptions();

  const chartData = {
    labels: CLASSES.map((c) => LABELS_CLASSE[c]),
    datasets: [
      {
        data: dados,
        backgroundColor: CLASSES.map((c) => CORES_CLASSE[c]),
        borderRadius: 4,
      },
    ],
  };

  return (
    <div
      className={cn(
        'absolute inset-0 flex flex-col rounded bg-card p-3 transition-all duration-500',
        visivel
          ? 'z-[2] translate-y-0 scale-100 opacity-100'
          : 'z-[1] translate-y-2 scale-[0.98] opacity-0 pointer-events-none',
      )}
    >
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[0.625rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
          {titulo}
        </h3>
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.625rem] font-semibold text-accent whitespace-nowrap">
          {escopo}
        </span>
      </div>

      <div className="relative min-h-0 flex-1">
        <Bar data={chartData} options={options} />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border-sub pt-3">
        {CLASSES.map((c) => (
          <span key={c} className="inline-flex items-center gap-1.5 text-[0.625rem] text-text-sec">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: CORES_CLASSE[c] }}
            />
            {LEGENDAS_CLASSE[c]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function ClassesChartCard() {
  const { data, isLoading } = useClassesChart();
  const contrato = useFilterStore((s) => s.contrato);
  const classe = useFilterStore((s) => s.classe);
  const [flipado, setFlipado] = useState(false);

  const escopo =
    contrato === 'todos' ? 'Toda a frota' : `Contrato ${contrato}`;

  const contexto = `${escopo} · ${
    classe === 'todas' ? 'todas as classes' : `classe ${classe === 'ND' ? 'N/D' : classe}`
  }`;

  const dadosAtivos = data
    ? CLASSES.map((c) => data.ativos[c])
    : [0, 0, 0, 0, 0];
  const dadosSubs = data
    ? CLASSES.map((c) => data.subativos[c])
    : [0, 0, 0, 0, 0];

  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
            Distribuição de classes
          </h2>
          <p className="truncate text-[0.6875rem] font-medium text-text-ter">{contexto}</p>
        </div>
        <button
          type="button"
          onClick={() => setFlipado((v) => !v)}
          title="Alternar ativos / sub-ativos"
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-subcard px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent active:scale-95"
        >
          <ArrowRightLeft size={12} className={cn('transition-transform', flipado && 'rotate-180')} />
          {flipado ? 'Ver ativos' : 'Ver sub-ativos'}
        </button>
      </div>

      <div className="relative h-[280px] w-full">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-text-ter">
            Carregando...
          </div>
        )}
        <CartaClasses
          titulo="Ativos por classe"
          escopo={escopo}
          dados={dadosAtivos}
          visivel={!flipado}
        />
        <CartaClasses
          titulo="Sub-ativos por classe"
          escopo={escopo}
          dados={dadosSubs}
          visivel={flipado}
        />
      </div>
    </div>
  );
}