import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Truck,
  Package,
  Filter,
  X,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import {
  useCriarEvento,
  useEditarEvento,
  useExcluirEvento,
  type EventoResponse,
} from '../hooks/useEventosMutations';
import { useListarEventos } from '../hooks/useEventos';
import { EventoForm } from '../components/EventoForm';
import { EventosTable } from '../components/EventosTable';
import { EventoDetalhesModal } from '../components/EventoDetalhesModal';
import { cn } from '@/lib/utils';
import { useBuscaInicial } from '@/hooks/useBuscaInicial';

type FiltroStatus = 'todos' | 'aberto' | 'andamento' | 'resolvido' | 'cancelado';
type FiltroTipo = 'todos' | 'ativos' | 'sub-ativos';

/* ============================================================
   STAT CARD
   ============================================================ */

function StatCard({
  icone: Icone,
  label,
  valor,
  cor = 'neutro',
  ativo,
  onClick,
}: {
  icone: typeof FileText;
  label: string;
  valor: number;
  cor?: 'neutro' | 'bom' | 'ruim' | 'alerta' | 'info';
  ativo?: boolean;
  onClick?: () => void;
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#4A9E72]', icone: 'text-[#4A9E72]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#B89040]', icone: 'text-[#B89040]' },
    info: { bg: 'bg-accent/8', border: 'border-accent/30', text: 'text-accent', icone: 'text-accent' },
  }[cor];

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex items-center gap-2.5 rounded-lg border p-3 text-left transition',
        paleta.bg,
        paleta.border,
        ativo && 'ring-2 ring-accent/40 ring-offset-1 ring-offset-card',
        onClick && 'hover:-translate-y-0.5 hover:shadow-md',
      )}
    >
      <Icone size={18} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-lg font-bold leading-none', paleta.text)}>
          {valor}
        </span>
        <span className="truncate text-[0.59375rem] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </Tag>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function EventosPage() {
  const [busca, setBusca] = useBuscaInicial();
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>('todos');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [wizardAberto, setWizardAberto] = useState(false);
  const [eventoEditando, setEventoEditando] = useState<EventoResponse | null>(null);
  const [eventoExcluindo, setEventoExcluindo] = useState<EventoResponse | null>(null);
  const [eventoDetalhes, setEventoDetalhes] = useState<number | null>(null);

  useEffect(() => {
    setPage(1);
  }, [busca, filtroStatus, filtroTipo, pageSize]);

  const { data, isLoading } = useListarEventos({ page, pageSize });
  const criar = useCriarEvento();
  const editar = useEditarEvento();
  const excluir = useExcluirEvento();

  const eventos = data?.items ?? [];
  const total = data?.total ?? 0;

  /* ---------- Estatísticas ---------- */
  const stats = useMemo(() => {
    let abertos = 0;
    let andamento = 0;
    let resolvidos = 0;
    let cancelados = 0;
    let emAtivos = 0;
    let emSubAtivos = 0;

    eventos.forEach((e) => {
      const s = (e.status ?? '').toLowerCase();
      if (s.includes('aberto')) abertos++;
      else if (s.includes('andamento')) andamento++;
      else if (s.includes('resolv')) resolvidos++;
      else if (s.includes('cancel')) cancelados++;

      if (e.ativo_codigo) emAtivos++;
      if (e.sub_ativo_codigo) emSubAtivos++;
    });

    return { abertos, andamento, resolvidos, cancelados, emAtivos, emSubAtivos };
  }, [eventos]);

  /* ---------- Filtragem combinada ---------- */
  const filtrados = useMemo(() => {
    return eventos.filter((e) => {
      // Busca livre
      if (busca.trim()) {
        const alvo = `${e.codigo ?? ''} ${e.tipo} ${e.descricao} ${e.ativo_codigo ?? ''} ${e.sub_ativo_codigo ?? ''} ${e.responsavel ?? ''}`.toLowerCase();
        if (!alvo.includes(busca.trim().toLowerCase())) return false;
      }

      // Filtro por status
      if (filtroStatus !== 'todos') {
        const s = (e.status ?? '').toLowerCase();
        if (filtroStatus === 'aberto' && !s.includes('aberto')) return false;
        if (filtroStatus === 'andamento' && !s.includes('andamento')) return false;
        if (filtroStatus === 'resolvido' && !s.includes('resolv')) return false;
        if (filtroStatus === 'cancelado' && !s.includes('cancel')) return false;
      }

      // Filtro por tipo (ativo vs sub-ativo)
      if (filtroTipo === 'ativos' && !e.ativo_codigo) return false;
      if (filtroTipo === 'sub-ativos' && !e.sub_ativo_codigo) return false;

      return true;
    });
  }, [eventos, busca, filtroStatus, filtroTipo]);

  const temFiltro =
    !!busca ||
    filtroStatus !== 'todos' ||
    filtroTipo !== 'todos';

  function limparFiltros() {
    setBusca('');
    setFiltroStatus('todos');
    setFiltroTipo('todos');
  }

  /* ---------- Handlers ---------- */
  function abrirNovo() {
    setEventoEditando(null);
    setWizardAberto(true);
  }

  function abrirEdicao(e: EventoResponse) {
    setEventoEditando(e);
    setWizardAberto(true);
  }

  function fecharWizard() {
    setWizardAberto(false);
    setEventoEditando(null);
  }

  async function salvar(dados: Record<string, unknown>) {
    if (eventoEditando) {
      await editar.mutateAsync({ codigo: String(eventoEditando.id), dados });
      toast.success('Evento atualizado');
    } else {
      await criar.mutateAsync(dados);
      toast.success('Evento criado');
      setPage(1);
    }
    fecharWizard();
  }

  async function confirmarExclusao() {
    if (!eventoExcluindo) return;
    try {
      await excluir.mutateAsync(String(eventoExcluindo.id));
      toast.success('Evento movido para a lixeira');
      setEventoExcluindo(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir';
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-4">
      {/* ============================================================
          HEADER
         ============================================================ */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/12 text-accent">
              <Activity size={18} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-text">Eventos</h1>
          </div>
          <p className="mt-1 text-[0.75rem] text-text-sec">
            {total} evento{total !== 1 ? 's' : ''} no total
            {temFiltro && ` · ${filtrados.length} nesta visualização`}
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-[0.75rem] font-semibold text-white shadow-sm transition hover:bg-accent-hover"
        >
          <Plus size={14} />
          Novo evento
        </button>
      </div>

      {/* ============================================================
          STATS
         ============================================================ */}
      {!isLoading && eventos.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard
            icone={AlertTriangle}
            label="Abertos"
            valor={stats.abertos}
            cor={stats.abertos > 0 ? 'alerta' : 'neutro'}
            ativo={filtroStatus === 'aberto'}
            onClick={() =>
              setFiltroStatus(filtroStatus === 'aberto' ? 'todos' : 'aberto')
            }
          />
          <StatCard
            icone={Activity}
            label="Em andamento"
            valor={stats.andamento}
            cor={stats.andamento > 0 ? 'info' : 'neutro'}
            ativo={filtroStatus === 'andamento'}
            onClick={() =>
              setFiltroStatus(filtroStatus === 'andamento' ? 'todos' : 'andamento')
            }
          />
          <StatCard
            icone={CheckCircle2}
            label="Resolvidos"
            valor={stats.resolvidos}
            cor="bom"
            ativo={filtroStatus === 'resolvido'}
            onClick={() =>
              setFiltroStatus(filtroStatus === 'resolvido' ? 'todos' : 'resolvido')
            }
          />
          <StatCard
            icone={TrendingUp}
            label="Total"
            valor={total}
            cor="neutro"
          />
        </div>
      )}

      {/* ============================================================
          FILTROS
         ============================================================ */}
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
        {/* Linha 1: busca + limpar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <Search size={14} className="shrink-0 text-text-ter" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por tipo, descrição, ativo, sub-ativo..."
              className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                className="flex h-4 w-4 items-center justify-center rounded-full bg-border text-[0.5625rem] text-text-sec hover:bg-text-ter hover:text-white"
                aria-label="Limpar busca"
              >
                <X size={9} />
              </button>
            )}
          </div>

          {temFiltro && (
            <button
              type="button"
              onClick={limparFiltros}
              className="flex items-center gap-1 rounded border border-border px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white"
            >
              <X size={11} />
              Limpar
            </button>
          )}
        </div>

        {/* Linha 2: filtros de status */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            <Filter size={10} />
            Status
          </span>
          {(
            [
              { id: 'todos', label: 'Todos', count: eventos.length },
              { id: 'aberto', label: 'Abertos', count: stats.abertos },
              { id: 'andamento', label: 'Em andamento', count: stats.andamento },
              { id: 'resolvido', label: 'Resolvidos', count: stats.resolvidos },
              { id: 'cancelado', label: 'Cancelados', count: stats.cancelados },
            ] as Array<{ id: FiltroStatus; label: string; count: number }>
          ).map((f) => {
            const ativo = filtroStatus === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroStatus(f.id)}
                className={cn(
                  'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.65625rem] font-semibold transition',
                  ativo
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-card text-text-sec hover:border-accent/50 hover:bg-accent-soft',
                )}
              >
                {f.label}
                <span
                  className={cn(
                    'rounded-full px-1 text-[0.5625rem]',
                    ativo ? 'bg-white/20 text-white' : 'bg-border text-text-ter',
                  )}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Linha 3: filtros de tipo */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            <Truck size={10} />
            Alvo
          </span>
          {(
            [
              { id: 'todos', label: 'Todos', icone: FileText },
              { id: 'ativos', label: 'Só ativos', icone: Truck },
              { id: 'sub-ativos', label: 'Só sub-ativos', icone: Package },
            ] as Array<{ id: FiltroTipo; label: string; icone: typeof Truck }>
          ).map((f) => {
            const ativo = filtroTipo === f.id;
            const Icone = f.icone;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroTipo(f.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.65625rem] font-semibold transition',
                  ativo
                    ? 'border-accent bg-accent text-white'
                    : 'border-border bg-card text-text-sec hover:border-accent/50 hover:bg-accent-soft',
                )}
              >
                <Icone size={10} />
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================
          TABELA
         ============================================================ */}
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <EventosTable
          eventos={filtrados}
          carregando={isLoading}
          onVerDetalhes={(e) => setEventoDetalhes(e.id)}
          onEditar={abrirEdicao}
          onExcluir={setEventoExcluindo}
        />

        {total > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
          />
        )}
      </div>

      {/* ============================================================
          MODAIS
         ============================================================ */}
      <EventoForm
        aberto={wizardAberto}
        modo={eventoEditando ? 'editar' : 'criar'}
        dadosIniciais={eventoEditando}
        onFechar={fecharWizard}
        onSalvar={salvar}
      />

      <EventoDetalhesModal
        eventoId={eventoDetalhes}
        aberto={!!eventoDetalhes}
        onFechar={() => setEventoDetalhes(null)}
        onEditar={(e) => {
          setEventoDetalhes(null);
          setEventoEditando(e);
          setWizardAberto(true);
        }}
        onExcluir={(e) => {
          setEventoDetalhes(null);
          setEventoExcluindo(e);
        }}
      />

      <ConfirmDialog
        aberto={!!eventoExcluindo}
        titulo={`Excluir evento ${eventoExcluindo?.tipo ?? ''}?`}
        descricao={
          'O evento vai para a lixeira. Você pode restaurá-lo pela aba Lixeira, se mudar de ideia.'
        }
        variante="danger"
        textoConfirmar="Mover para a lixeira"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setEventoExcluindo(null)}
        carregando={excluir.isPending}
      />
    </div>
  );
}