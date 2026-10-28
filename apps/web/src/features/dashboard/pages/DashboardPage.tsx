import { useEffect } from 'react';
import { Filtros } from '../components/Filtros';
import { KpiGrid } from '../components/KpiGrid';
import { ChartsGrid } from '../components/ChartsGrid';
import { TablesGrid } from '../components/TablesGrid';
import { InspectorSheet } from '../components/InspectorSheet';
import { FocusHero } from '../components/FocusHero';
import { Breadcrumb } from '../components/Breadcrumb';
import { useFilterStore } from '@/stores/filter-store';

export function DashboardPage() {
  const focoId = useFilterStore((s) => s.focoId);
  const selecionado = useFilterStore((s) => s.selecionado);
  const setSelecionado = useFilterStore((s) => s.setSelecionado);
  const sairDoFoco = useFilterStore((s) => s.sairDoFoco);

  // ESC global: fecha inspector, ou sai do foco (nessa ordem)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selecionado) setSelecionado(null);
      else if (focoId) sairDoFoco();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selecionado, focoId, setSelecionado, sairDoFoco]);

  return (
    <div className="space-y-0">
      <Breadcrumb />
      <Filtros />
      <FocusHero />
      <KpiGrid />
      <div className="mt-4">
        <ChartsGrid />
      </div>
      <TablesGrid />
      <InspectorSheet />
    </div>
  );
}