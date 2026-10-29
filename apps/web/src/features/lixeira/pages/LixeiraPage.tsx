import { useEffect, useMemo, useState } from 'react';
import {
  Trash2,
  Search,
  Shield,
  Info,
  CheckCircle2,
  X,
  Filter,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import { LixeiraTabs } from '../components/LixeiraTabs';
import { LixeiraTable } from '../components/LixeiraTable';
import {
  useListarAtivosExcluidos,
  useListarSubAtivosExcluidos,
  useListarPneusExcluidos,
  useListarEventosExcluidos,
  useRestaurar,
  formatarTempoExcluido,
  mapearAtivo,
  mapearSubAtivo,
  mapearPneu,
  mapearEvento,
  type TipoLixeira,
  type ItemGenerico,
} from '../hooks/useLixeira';
import { cn } from '@/lib/utils';

/* ============================================================
   HELPERS
   ============================================================ */

type FiltroPeriodo = 'todos' | '7d' | '30d' | '90d';

const PERIODOS: Array<{ id: FiltroPeriodo; label: string; dias: number | null }> = [
  { id: 'todos', label: 'Todo período', dias: null },
  { id: '7d', label: 'Últimos 7 dias', dias: 7 },
  { id: '30d', label: 'Últimos 30 dias', dias: 30 },
  { id: '90d', label: 'Últimos 90 dias', dias: 90 },
];

/* ============================================================
   STAT CARD
   ============================================================ */

function StatCard({
  icone: Icone,
  label,
  valor,
  cor = 'neutro',
}: {
  icone: typeof Trash2;
  label: string;
  valor: number | string;
  cor?: 'neutro' | 'bom' | 'ruim' | 'alerta' | 'info';
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#376F51]', icone: 'text-[#376F51]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#8F6D2E]', icone: 'text-[#8F6D2E]' },
    info: { bg: 'bg-accent/8', border: 'border-accent/30', text: 'text-accent', icone: 'text-accent' },
  }[cor];

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-lg border p-3',
        paleta.bg,
        paleta.border,
      )}
    >
      <Icone size={18} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-lg font-bold leading-none', paleta.text)}>
          {valor}
        </span>
        <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function LixeiraPage() {
  const [tipo, setTipo] = useState<TipoLixeira>('ativos');
  const [busca, setBusca] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const [filtroPeriodo, setFiltroPeriodo] = useState<FiltroPeriodo>('todos');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [restaurando, setRestaurando] = useState<string | null>(null);
  const [confirmandoRestaurar, setConfirmandoRestaurar] = useState<{
    codigo: string;
    nome: string;
  } | null>(null);

  /* ---------- Debounce da busca ---------- */
  useEffect(() => {
    const t = setTimeout(() => setBuscaDebounced(busca), 300);
    return () => clearTimeout(t);
  }, [busca]);

  /* ---------- Reset ao trocar tipo/filtros ---------- */
  useEffect(() => {
    setPage(1);
  }, [tipo, buscaDebounced, filtroPeriodo, pageSize]);

  /* ---------- Queries paralelas (cada uma com page=1 e pageSize=1 só para contagem) ---------- */
  const ativosTotalQ = useListarAtivosExcluidos({ page: 1, pageSize: 500 });
  const subAtivosTotalQ = useListarSubAtivosExcluidos({ page: 1, pageSize: 500 });
  const pneusTotalQ = useListarPneusExcluidos({ page: 1, pageSize: 500 });
  const eventosTotalQ = useListarEventosExcluidos({ page: 1, pageSize: 500 });

  /* ---------- Query da aba atual (paginada) ---------- */
  const ativosQ = useListarAtivosExcluidos(
    tipo === 'ativos' ? { page, pageSize } : undefined,
  );
  const subAtivosQ = useListarSubAtivosExcluidos(
    tipo === 'sub-ativos' ? { page, pageSize } : undefined,
  );
  const pneusQ = useListarPneusExcluidos(
    tipo === 'pneus' ? { page, pageSize } : undefined,
  );
  const eventosQ = useListarEventosExcluidos(
    tipo === 'eventos' ? { page, pageSize } : undefined,
  );

  /* ---------- Mutations de restauração ---------- */
  const restaurarAtivo = useRestaurar('ativos');
  const restaurarSubAtivo = useRestaurar('sub-ativos');
  const restaurarPneu = useRestaurar('pneus');
  const restaurarEvento = useRestaurar('eventos');

  /* ---------- Contagens (só os realmente excluídos) ---------- */
  const contagens = useMemo(
    () => ({
      ativos: (ativosTotalQ.data?.items ?? []).filter((a) => a.excluido_em).length,
      'sub-ativos': (subAtivosTotalQ.data?.items ?? []).filter((s) => s.excluido_em).length,
      pneus: (pneusTotalQ.data?.items ?? []).filter((p) => p.excluido_em).length,
      eventos: (eventosTotalQ.data?.items ?? []).filter((e) => e.excluido_em).length,
    }),
    [ativosTotalQ.data, subAtivosTotalQ.data, pneusTotalQ.data, eventosTotalQ.data],
  );

  /* ---------- Items da aba atual ---------- */
  const itemsMapeados: ItemGenerico[] = useMemo(() => {
    let bruto: any[] = [];
    if (tipo === 'ativos') bruto = ativosQ.data?.items ?? [];
    else if (tipo === 'sub-ativos') bruto = subAtivosQ.data?.items ?? [];
    else if (tipo === 'pneus') bruto = pneusQ.data?.items ?? [];
    else if (tipo === 'eventos') bruto = eventosQ.data?.items ?? [];

    let mapeados: ItemGenerico[] = [];
    if (tipo === 'ativos') mapeados = bruto.filter((a) => a.excluido_em).map(mapearAtivo);
    else if (tipo === 'sub-ativos') mapeados = bruto.filter((s) => s.excluido_em).map(mapearSubAtivo);
    else if (tipo === 'pneus') mapeados = bruto.filter((p) => p.excluido_em).map(mapearPneu);
    else if (tipo === 'eventos') mapeados = bruto.filter((e) => e.excluido_em).map(mapearEvento);

    // Filtro de busca
    if (buscaDebounced.trim()) {
      const termo = buscaDebounced.trim().toLowerCase();
      mapeados = mapeados.filter((i) => {
        const alvo = `${i.codigo} ${i.descricao} ${Object.values(i.detalhes ?? {}).join(' ')}`.toLowerCase();
        return alvo.includes(termo);
      });
    }

    // Filtro de período
    const periodoCfg = PERIODOS.find((p) => p.id === filtroPeriodo);
    if (periodoCfg?.dias) {
      const limite = new Date();
      limite.setDate(limite.getDate() - periodoCfg.dias);
      mapeados = mapeados.filter((i) => {
        const d = new Date(i.excluido_em);
        return d >= limite;
      });
    }

    return mapeados;
  }, [
    tipo,
    ativosQ.data,
    subAtivosQ.data,
    pneusQ.data,
    eventosQ.data,
    buscaDebounced,
    filtroPeriodo,
  ]);

  /* ---------- Total e pagina (usando total da API) ---------- */
  const totalDaAba = (() => {
    if (tipo === 'ativos') return ativosQ.data?.total ?? 0;
    if (tipo === 'sub-ativos') return subAtivosQ.data?.total ?? 0;
    if (tipo === 'pneus') return pneusQ.data?.total ?? 0;
    return eventosQ.data?.total ?? 0;
  })();

  const totalFiltrado = itemsMapeados.length;

  const carregando =
    tipo === 'ativos'
      ? ativosQ.isLoading
      : tipo === 'sub-ativos'
        ? subAtivosQ.isLoading
        : tipo === 'pneus'
          ? pneusQ.isLoading
          : eventosQ.isLoading;

  /* ---------- Estatísticas ---------- */
  const totalGeral = Object.values(contagens).reduce((a, b) => a + b, 0);
  const recentes = itemsMapeados.filter(
    (i) => formatarTempoExcluido(i.excluido_em).diasAtras <= 7,
  ).length;
  const antigos = itemsMapeados.filter(
    (i) => formatarTempoExcluido(i.excluido_em).diasAtras > 30,
  ).length;

  const temFiltro = !!busca || filtroPeriodo !== 'todos';

  /* ---------- Restaurar ---------- */
  function pedirConfirmacao(codigo: string) {
    const item = itemsMapeados.find((i) => i.codigo === codigo);
    setConfirmandoRestaurar({
      codigo,
      nome: item?.descricao ?? codigo,
    });
  }

  async function confirmarRestauracao() {
    if (!confirmandoRestaurar) return;
    const codigo = confirmandoRestaurar.codigo;
    setRestaurando(codigo);
    setConfirmandoRestaurar(null);

    try {
      if (tipo === 'ativos') await restaurarAtivo.mutateAsync(codigo);
      else if (tipo === 'sub-ativos') await restaurarSubAtivo.mutateAsync(codigo);
      else if (tipo === 'pneus') await restaurarPneu.mutateAsync(codigo);
      else if (tipo === 'eventos') await restaurarEvento.mutateAsync(codigo);

      toast.success(`${codigo} restaurado com sucesso`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao restaurar';
      toast.error(msg);
    } finally {
      setRestaurando(null);
    }
  }

  function limparFiltros() {
    setBusca('');
    setBuscaDebounced('');
    setFiltroPeriodo('todos');
  }

  return (
    <div className="space-y-4">
      {/* ============================================================
          HEADER
         ============================================================ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-d/10 text-d">
              <Trash2 size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-text">Lixeira</h1>
              <p className="text-[11.5px] text-text-sec">
                Itens excluídos · podem ser restaurados a qualquer momento
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[10.5px] text-text-sec">
          <Shield size={11} className="text-a" />
          <span>Soft delete · nada é apagado permanentemente</span>
        </div>
      </div>

      {/* ============================================================
          STATS
         ============================================================ */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard
          icone={Trash2}
          label="Total na lixeira"
          valor={totalGeral}
          cor="info"
        />
        <StatCard
          icone={CheckCircle2}
          label="Recentes (≤7d)"
          valor={recentes}
          cor="bom"
        />
        <StatCard
          icone={AlertTriangle}
          label="Antigos (>30d)"
          valor={antigos}
          cor={antigos > 0 ? 'ruim' : 'neutro'}
        />
        <StatCard
          icone={Filter}
          label="Filtrados"
          valor={totalFiltrado}
          cor={temFiltro ? 'alerta' : 'neutro'}
        />
      </div>

      {/* ============================================================
          TABS
         ============================================================ */}
      <LixeiraTabs
        tipo={tipo}
        onChange={(t) => {
          setTipo(t);
          setPage(1);
        }}
        contagens={contagens}
      />

      {/* ============================================================
          FILTROS
         ============================================================ */}
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <Search size={13} className="shrink-0 text-text-ter" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, descrição, dados..."
              className="min-w-0 flex-1 border-none bg-transparent text-[11.5px] text-text outline-none placeholder:text-text-ter"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="flex h-4 w-4 items-center justify-center rounded-full bg-border text-[9px] text-text-sec hover:bg-text-ter hover:text-white"
                aria-label="Limpar busca"
              >
                <X size={9} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            {PERIODOS.map((p) => {
              const ativo = filtroPeriodo === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setFiltroPeriodo(p.id)}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition',
                    ativo
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-card text-text-sec hover:border-accent/50 hover:bg-accent-soft',
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          {temFiltro && (
            <button
              type="button"
              onClick={limparFiltros}
              className="flex items-center gap-1 rounded border border-border px-2.5 py-1.5 text-[10.5px] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white"
            >
              <X size={11} />
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* ============================================================
          TABELA + PAGINAÇÃO
         ============================================================ */}
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <LixeiraTable
          tipo={tipo}
          items={itemsMapeados}
          carregando={carregando}
          onRestaurar={pedirConfirmacao}
          restaurando={restaurando}
        />

        {totalDaAba > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={totalDaAba}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* ============================================================
          INFO FOOTER
         ============================================================ */}
      <div className="flex items-center gap-2 rounded-lg border border-border-sub bg-subcard px-3 py-2 text-[10.5px] text-text-ter">
        <Info size={11} />
        <span>
          Itens na lixeira ficam salvos no banco. Você pode restaurar a qualquer
          momento — nada é apagado permanentemente.
        </span>
      </div>

      {/* ============================================================
          CONFIRMAÇÃO
         ============================================================ */}
      <ConfirmDialog
        aberto={!!confirmandoRestaurar}
        titulo={`Restaurar ${confirmandoRestaurar?.codigo ?? ''}?`}
        descricao={`O item "${confirmandoRestaurar?.nome}" voltará a aparecer em todas as telas do sistema, incluindo dashboards e listas.`}
        variante="default"
        textoConfirmar="Restaurar"
        onConfirmar={confirmarRestauracao}
        onCancelar={() => setConfirmandoRestaurar(null)}
        carregando={!!restaurando}
      />
    </div>
  );
}