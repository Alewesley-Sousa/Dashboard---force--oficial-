import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip } from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import { useDisponibilidade } from '../../hooks/useDisponibilidade';
import { CORES_CLASSE, LABELS_CLASSE } from '@/lib/classes-config';
import { tooltipPadrao } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

ChartJS.register(ArcElement, Tooltip, ChartDataLabels);

function tomPercentual(pct: number): string {
  if (pct >= 80) return 'text-a';
  if (pct >= 50) return 'text-c';
  return 'text-d';
}

export function AvailabilityGauge() {
  const { data, isLoading } = useDisponibilidade();

  if (isLoading || !data) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-border bg-card p-4 text-sm text-text-ter">
        Carregando disponibilidade...
      </div>
    );
  }

  const semIndisponiveis = data.semIndisponiveis;

  const dataChart = {
    labels: ['Disponível', 'Indisponível'],
    datasets: [
      {
        data: [data.disponivel, data.indisponivel],
        backgroundColor: [CORES_CLASSE.A, semIndisponiveis ? CORES_CLASSE.ND : CORES_CLASSE.D],
        borderWidth: 0,
        spacing: 2,
        hoverOffset: semIndisponiveis ? 0 : 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    rotation: -90,
    circumference: 180,
    cutout: '72%',
    animation: { duration: 800 },
    plugins: {
      legend: { display: false },
      datalabels: { display: false },
      tooltip: {
        ...tooltipPadrao(),
        callbacks: {
          label: (ctx: any) => {
            if (semIndisponiveis && ctx.dataIndex === 1) return;
            const pct = data.total ? Math.round((ctx.parsed / data.total) * 100) : 0;
            return `${ctx.label}: ${ctx.parsed} (${pct}%)`;
          },
        },
      },
    },
  };

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm',
        semIndisponiveis && 'opacity-100',
      )}
    >
      {/* Header */}
      <div className="mb-4">
        <h2 className="mb-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
          Disponibilidade de ativos
        </h2>
        <p
          className={cn(
            'truncate text-[0.6875rem] font-medium',
            data.contextoAtivo ? 'text-accent font-semibold' : 'text-text-ter',
          )}
        >
          {data.contexto}
        </p>
      </div>

      {/* Gauge */}
      <div className="flex flex-col items-center gap-3 py-2">
        <div
          className={cn(
            'relative mx-auto w-full max-w-[300px]',
            'aspect-[2/1]',
            'drop-shadow-[0_4px_16px_rgba(4,75,217,0.08)]',
            semIndisponiveis && 'drop-shadow-[0_4px_16px_rgba(120,130,150,0.08)]',
          )}
        >
          <Doughnut data={dataChart} options={options} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end gap-0.5 pb-1">
            <span
              className={cn(
                'text-[2.375rem] font-bold leading-none tracking-tight transition-colors',
                semIndisponiveis ? 'text-text-sec' : tomPercentual(data.percentual),
              )}
            >
              {data.percentual}%
            </span>
            <span className="text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-text-ter">
              disponível
            </span>
          </div>
        </div>

        {/* Base do cálculo */}
        <p className="text-center text-[0.65625rem] text-text-ter">
          <strong className="text-text-sec">{data.base.classificados}</strong> ativos classificados
          {data.base.semClassificacao > 0 && (
            <>
              {' · '}
              <span className="italic opacity-75">
                {data.base.semClassificacao} sem classificação (excluídos)
              </span>
            </>
          )}
        </p>

        {/* Composição A+B+C — agora com dados reais da API */}
        <div className="hidden flex-wrap items-center justify-center gap-2 rounded-full border border-border-sub bg-subcard px-4 py-2 sm:flex">
          {(['A', 'B', 'C'] as const).map((c, i) => (
            <span key={c} className="inline-flex items-center gap-1.5 text-[0.6875rem]">
              {i > 0 && <span className="text-text-ter opacity-60">-</span>}
              <span
                className="h-[7px] w-[7px] shrink-0 rounded-full"
                style={{ backgroundColor: CORES_CLASSE[c] }}
              />
              <span
                className="font-bold"
                style={{
                  color:
                    c === 'A' ? '#2FA861' : c === 'B' ? '#B89936' : '#C97A3B',
                }}
              >
                {LABELS_CLASSE[c]}
              </span>
              <span className="font-bold text-text">
                {data.composicao[c]}
              </span>
            </span>
          ))}
        </div>
      </div>

      {/* Legenda principal */}
      <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border-sub pt-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded border border-a/35 bg-[linear-gradient(135deg,rgba(47,191,113,0.14),rgba(47,191,113,0.06))] p-4 transition hover:-translate-y-0.5 hover:shadow-[0_6px_18px_rgba(47,191,113,0.18)]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-a shadow-[0_0_0_4px_rgba(47,191,113,0.2)]" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-[0.75rem] font-bold text-[#2FA861]">Disponíveis</span>
            <span className="text-[0.625rem] text-text-ter">disponivel = true</span>
          </div>
          <span className="text-[1.5rem] font-extrabold leading-none tracking-tight text-[#2FA861]">
            {data.disponivel}
          </span>
        </div>

        <div
          className={cn(
            'flex items-center gap-3 rounded border p-4 transition hover:-translate-y-0.5',
            semIndisponiveis
              ? 'border-nd/30 bg-[linear-gradient(135deg,rgba(176,183,195,0.1),rgba(176,183,195,0.04))] opacity-75'
              : 'border-d/35 bg-[linear-gradient(135deg,rgba(217,74,74,0.14),rgba(217,74,74,0.06))] hover:shadow-[0_6px_18px_rgba(217,74,74,0.18)]',
          )}
        >
          <span
            className={cn(
              'h-2.5 w-2.5 shrink-0 rounded-full',
              semIndisponiveis
                ? 'bg-nd shadow-[0_0_0_4px_rgba(176,183,195,0.15)]'
                : 'bg-d shadow-[0_0_0_4px_rgba(217,74,74,0.2)]',
            )}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <span
              className={cn(
                'text-[0.75rem] font-bold',
                semIndisponiveis ? 'text-text-ter' : 'text-[#D45555]',
              )}
            >
              Indisponíveis
            </span>
            <span className="text-[0.625rem] text-text-ter">disponivel = false</span>
          </div>
          <span
            className={cn(
              'text-[1.5rem] font-extrabold leading-none tracking-tight',
              semIndisponiveis ? 'text-text-ter' : 'text-[#D45555]',
            )}
          >
            {data.indisponivel}
          </span>
        </div>
      </div>
    </div>
  );
}