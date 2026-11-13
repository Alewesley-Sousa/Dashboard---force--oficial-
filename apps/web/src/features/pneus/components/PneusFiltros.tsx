import { X, Search } from 'lucide-react';
import { useOpcoesPneus, type FiltrosPneus } from '../hooks/usePneus';
import { EIXOS_PNEU, LADOS_PNEU, uniq } from '@/lib/constantes';
import { cn } from '@/lib/utils';

type Props = {
  busca: string;
  onBuscaChange: (v: string) => void;
  filtros: FiltrosPneus;
  onFiltrosChange: (f: FiltrosPneus) => void;
  onLimpar: () => void;
};

/* Classe compartilhada por todos os selects (evita repetição e garante cor) */
const CLASSE_SELECT =
  'rounded border border-border bg-subcard px-2.5 py-1.5 text-xs font-medium text-text outline-none focus:border-accent';

export function PneusFiltros({
  busca,
  onBuscaChange,
  filtros,
  onFiltrosChange,
  onLimpar,
}: Props) {
  const { data: opcoes } = useOpcoesPneus();

  const eixos = uniq([...EIXOS_PNEU, ...(opcoes?.eixos ?? [])]);
  const lados = uniq([...LADOS_PNEU, ...(opcoes?.lados ?? [])]);
  const ativos = (opcoes?.ativos ?? []).map((a) => {
    const partes = [a.codigo];
    if (a.placa) partes.push(a.placa);
    return partes.join(' — ');
  });

  const temFiltro =
    !!filtros.ativo ||
    !!filtros.eixo ||
    !!filtros.lado ||
    filtros.dotMin !== undefined ||
    filtros.dotMax !== undefined ||
    filtros.sulcoMin !== undefined ||
    filtros.sulcoMax !== undefined ||
    !!filtros.situacao ||
    !!busca;

  function set<K extends keyof FiltrosPneus>(campo: K, valor: FiltrosPneus[K]) {
    onFiltrosChange({ ...filtros, [campo]: valor });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
      {/* Linha 1: busca + ativo pai + situação */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <Search size={14} className="shrink-0 text-text-ter" />
          <input
            type="text"
            value={busca}
            onChange={(e) => onBuscaChange(e.target.value)}
            placeholder="Buscar por código, DOT, marca..."
            className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
          />
        </div>

        <select
          value={filtros.ativo ?? ''}
          onChange={(e) => set('ativo', e.target.value || undefined)}
          className={cn(
            CLASSE_SELECT,
            filtros.ativo && 'border-accent bg-accent-soft',
          )}
          style={{ colorScheme: 'light dark' }}
        >
          <option value="">Todos os ativos</option>
          {ativos.map((a) => {
            const codigo = a.split(' — ')[0];
            return (
              <option key={codigo} value={codigo}>
                {a}
              </option>
            );
          })}
        </select>

        <select
          value={filtros.situacao ?? ''}
          onChange={(e) =>
            set(
              'situacao',
              (e.target.value || undefined) as
                | 'instalados'
                | 'estoque'
                | undefined,
            )
          }
          className={cn(
            CLASSE_SELECT,
            filtros.situacao && 'border-accent bg-accent-soft',
          )}
          style={{ colorScheme: 'light dark' }}
        >
          <option value="">Todos</option>
          <option value="instalados">Instalados</option>
          <option value="estoque">Em estoque</option>
        </select>

        {temFiltro && (
          <button
            type="button"
            onClick={onLimpar}
            className="flex items-center gap-1 rounded border border-border px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white"
          >
            <X size={12} />
            Limpar
          </button>
        )}
      </div>

      {/* Linha 2: eixo + lado */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          Posição
        </span>

        <select
          value={filtros.eixo ?? ''}
          onChange={(e) => set('eixo', e.target.value || undefined)}
          className={cn(
            CLASSE_SELECT,
            filtros.eixo && 'border-accent bg-accent-soft',
          )}
          style={{ colorScheme: 'light dark' }}
        >
          <option value="">Todos os eixos</option>
          {eixos.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>

        <select
          value={filtros.lado ?? ''}
          onChange={(e) => set('lado', e.target.value || undefined)}
          className={cn(
            CLASSE_SELECT,
            filtros.lado && 'border-accent bg-accent-soft',
          )}
          style={{ colorScheme: 'light dark' }}
        >
          <option value="">Todos os lados</option>
          {lados.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {/* Linha 3: DOT + Sulco (faixas) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          DOT
        </span>
        <input
          type="number"
          value={filtros.dotMin ?? ''}
          onChange={(e) =>
            set('dotMin', e.target.value === '' ? undefined : Number(e.target.value))
          }
          placeholder="De"
          className={cn(
            'w-20 rounded border border-border bg-subcard px-2 py-1.5 text-xs text-text outline-none focus:border-accent',
            filtros.dotMin !== undefined && 'border-accent bg-accent-soft',
          )}
        />
        <span className="text-text-ter">→</span>
        <input
          type="number"
          value={filtros.dotMax ?? ''}
          onChange={(e) =>
            set('dotMax', e.target.value === '' ? undefined : Number(e.target.value))
          }
          placeholder="Até"
          className={cn(
            'w-20 rounded border border-border bg-subcard px-2 py-1.5 text-xs text-text outline-none focus:border-accent',
            filtros.dotMax !== undefined && 'border-accent bg-accent-soft',
          )}
        />

        <span className="ml-3 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          Sulco (mm)
        </span>
        <input
          type="number"
          step="0.1"
          value={filtros.sulcoMin ?? ''}
          onChange={(e) =>
            set(
              'sulcoMin',
              e.target.value === '' ? undefined : Number(e.target.value),
            )
          }
          placeholder="De"
          className={cn(
            'w-20 rounded border border-border bg-subcard px-2 py-1.5 text-xs text-text outline-none focus:border-accent',
            filtros.sulcoMin !== undefined && 'border-accent bg-accent-soft',
          )}
        />
        <span className="text-text-ter">→</span>
        <input
          type="number"
          step="0.1"
          value={filtros.sulcoMax ?? ''}
          onChange={(e) =>
            set(
              'sulcoMax',
              e.target.value === '' ? undefined : Number(e.target.value),
            )
          }
          placeholder="Até"
          className={cn(
            'w-20 rounded border border-border bg-subcard px-2 py-1.5 text-xs text-text outline-none focus:border-accent',
            filtros.sulcoMax !== undefined && 'border-accent bg-accent-soft',
          )}
        />
      </div>
    </div>
  );
}