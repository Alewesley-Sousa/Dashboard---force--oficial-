import { useTopAtivos } from '../hooks/useTopAtivos';
import { useFilterStore } from '@/stores/filter-store';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';

function classeDias(dias: number): string {
  if (dias >= 180) return 'bg-d/20 text-[#ff9e9e]';
  if (dias >= 60) return 'bg-c/20 text-[#ffb07e]';
  return 'bg-border text-text-sec';
}

export function TopAtivosTable() {
  const { data, isLoading } = useTopAtivos();
  const focoId = useFilterStore((s) => s.focoId);
  const selecionado = useFilterStore((s) => s.selecionado);
  const setSelecionado = useFilterStore((s) => s.setSelecionado);
  const setFoco = useFilterStore((s) => s.setFoco);

  const itens = data?.itens ?? [];
  const titulo = focoId ? 'Ativo em foco' : 'Top 7 ativos — D/C';

  return (
    <div className="flex min-w-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm border-t-2 border-t-accent">
      <h2 className="mb-4 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
        {titulo}
      </h2>

      {/* Mobile: linhas compactas (toque seleciona) */}
      <ul className="flex flex-col gap-1 md:hidden">
        {isLoading && itens.length === 0 && (
          <li className="py-4 text-center text-xs italic text-text-ter">Carregando...</li>
        )}
        {!isLoading && itens.length === 0 && (
          <li className="py-4 text-center text-xs italic text-text-ter">Nenhum ativo D ou C com esse filtro</li>
        )}
        {itens.map((item) => {
          const ativo = selecionado?.id === item.codigo && selecionado?.tipo === 'ativo';
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setSelecionado({ id: item.codigo, tipo: 'ativo' })}
                className={cn(
                  'flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors',
                  item.classe === 'D' && 'bg-d/[0.06]',
                  item.classe === 'C' && 'bg-c/[0.06]',
                  ativo ? 'border-accent/45 bg-accent/15' : 'border-border-sub',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="text-[0.8125rem] font-bold text-text">{item.codigo}</span>
                  <span className="min-w-0 flex-1 truncate text-[0.75rem] text-text-sec">{item.placa ?? '—'}</span>
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
                    style={{
                      backgroundColor: `${CORES_CLASSE[item.classe as Classe]}73`,
                      color: item.classe === 'D' ? '#FFFFFF' : '#0A0C12',
                    }}
                  >
                    {LABELS_CLASSE[item.classe as Classe]}
                  </span>
                  <span
                    className={cn(
                      'inline-flex whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.625rem] font-bold',
                      classeDias(item.diasEmAberto),
                    )}
                  >
                    {item.diasEmAberto}d
                  </span>
                </span>
                {item.recomendacao && (
                  <span className="line-clamp-2 text-[0.6875rem] leading-snug text-text-sec">{item.recomendacao}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full min-w-[480px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Asset ID
              </th>
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Placa
              </th>
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Classe
              </th>
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Data evento
              </th>
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Dias
              </th>
              <th className="whitespace-nowrap px-1.5 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">
                Recomendação
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading && itens.length === 0 && (
              <tr>
                <td colSpan={6} className="py-5 text-center text-xs italic text-text-ter">
                  Carregando...
                </td>
              </tr>
            )}
            {!isLoading && itens.length === 0 && (
              <tr>
                <td colSpan={6} className="py-5 text-center text-xs italic text-text-ter">
                  Nenhum ativo D ou C com esse filtro
                </td>
              </tr>
            )}
            {itens.map((item) => {
              const selecionadoAqui =
                selecionado?.id === item.codigo && selecionado?.tipo === 'ativo';
              return (
                <tr
                  key={item.id}
                  onClick={() => setSelecionado({ id: item.codigo, tipo: 'ativo' })}
                  onDoubleClick={() => setFoco(item.codigo)}
                  className={cn(
                    'cursor-pointer border-b border-border-sub transition-colors',
                    item.classe === 'D' && 'bg-d/[0.06]',
                    item.classe === 'C' && 'bg-c/[0.06]',
                    selecionadoAqui
                      ? 'bg-accent/15 outline outline-1 -outline-offset-1 outline-accent/45'
                      : 'hover:bg-accent/10',
                  )}
                >
                  <td className="px-1.5 py-2.5 align-top font-medium text-text">
                    {item.codigo}
                  </td>
                  <td className="px-1.5 py-2.5 align-top text-text">
                    {item.placa ?? '—'}
                  </td>
                  <td className="px-1.5 py-2.5 align-top">
                    <span
                      className="inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
                      style={{
                        backgroundColor: `${CORES_CLASSE[item.classe as Classe]}73`,
                        color:
                          item.classe === 'A'
                            ? '#0A0C12'
                            : item.classe === 'B' || item.classe === 'C'
                              ? '#0A0C12'
                              : '#FFFFFF',
                      }}
                    >
                      {LABELS_CLASSE[item.classe as Classe]}
                    </span>
                  </td>
                  <td className="px-1.5 py-2.5 align-top text-text">
                    {item.dataEventoMaisAntigo ?? '—'}
                  </td>
                  <td className="px-1.5 py-2.5 align-top">
                    <span
                      className={cn(
                        'inline-flex whitespace-nowrap rounded-full px-1.5 py-0.5 text-[0.625rem] font-bold',
                        classeDias(item.diasEmAberto),
                      )}
                    >
                      {item.diasEmAberto}d
                    </span>
                  </td>
                  <td className="max-w-[220px] px-1.5 py-2.5 align-top text-[0.71875rem] leading-snug text-text">
                    {item.recomendacao ?? '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}