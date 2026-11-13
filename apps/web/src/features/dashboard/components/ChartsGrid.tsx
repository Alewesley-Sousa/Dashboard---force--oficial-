import { ClassesChartCard } from './charts/ClassesChartCard';
import { ContratoSlot } from './charts/ContratoSlot';
import { AvailabilityGauge } from './charts/AvailabilityGauge';

export function ChartsGrid() {
  return (
    <div className="@container mb-4 flex flex-col gap-4">
      {/* Linha 1: Classes + Slot direito (heatmap ou donut) */}
      <div className="grid items-stretch gap-4 @4xl:grid-cols-[minmax(20rem,5fr)_minmax(0,7fr)]">
        <ClassesChartCard />
        <div className="flex min-w-0 flex-col">
          <ContratoSlot />
        </div>
      </div>

      {/* Linha 2: Disponibilidade (largura total) */}
      <AvailabilityGauge />
    </div>
  );
}