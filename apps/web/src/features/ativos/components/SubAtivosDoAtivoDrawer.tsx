import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  LayoutGrid,
  List,
  Filter,
  Copy,
  Check,
  Package,
  PackageX,
  AlertTriangle,
  Radio,
  Armchair,
  Monitor,
  Wifi,
  Battery,
  Cog,
  Box,
  ArrowUpDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { cn } from '@/lib/utils';

type SubAtivo = {
  id: number;
  codigo: string;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  status: string | null;
  classe: Classe;
  disponivel: boolean;
  observacoes: string | null;
};

type RespostaLista = {
  items: SubAtivo[];
  total: number;
  page: number;
  pageSize: number;
};

type Props = {
  ativoCodigo: string;
  aberto: boolean;
  onFechar: () => void;
};

type ViewMode = 'lista' | 'grid';
type Ordem = 'codigo' | 'classe' | 'disponibilidade';

const CLASSES_ORDEM: Record<Classe, number> = {
  D: 0,
  C: 1,
  B: 2,
  A: 3,
  ND: 4,
};

const CLASSES_FILTRO: Array<Classe | 'todas'> = ['todas', 'A', 'B', 'C', 'D', 'ND'];

function iconePorTipo(tipo: string | null) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('rádio') || t.includes('radio')) return Radio;
  if (t.includes('cadeira') || t.includes('assento') || t.includes('banqueta') || t.includes('sofá') || t.includes('sofa')) return Armchair;
  if (t.includes('monitor') || t.includes('tv') || t.includes('cpu') || t.includes('notebook') || t.includes('impressora') || t.includes('scanner') || t.includes('teclado') || t.includes('mouse')) return Monitor;
  if (t.includes('câmera') || t.includes('camera') || t.includes('starlink') || t.includes('antena')) return Wifi;
  if (t.includes('bateria') || t.includes('nobreak') || t.includes('fonte') || t.includes('extensão')) return Battery;
  if (t.includes('gerador') || t.includes('ar condicionado') || t.includes('central de ar')) return Cog;
  if (t.includes('cone') || t.includes('placa') || t.includes('extintor') || t.includes('toldo') || t.includes('lona')) return Box;
  return Package;
}

function BadgeClasse({ classe }: { classe: Classe }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
      style={{
        backgroundColor: `${cor}20`,
        color: textoEscuro ? '#376F51' : cor,
        border: `1px solid ${cor}50`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cor }} />
      {LABELS_CLASSE[classe]}
    </span>
  );
}

function PillDisponibilidade({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
        disponivel
          ? 'bg-a/12 text-[#4A9E72] ring-1 ring-a/25'
          : 'bg-d/12 text-[#B85450] ring-1 ring-d/25',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', disponivel ? 'bg-[#4A9E72]' : 'bg-[#B85450]')} />
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}

function StatCard({
  label,
  valor,
  cor,
  icone: Icone,
}: {
  label: string;
  valor: number;
  cor: 'neutro' | 'bom' | 'ruim' | 'alerta';
  icone: typeof Package;
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#4A9E72]', icone: 'text-[#4A9E72]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#B89040]', icone: 'text-[#B89040]' },
  }[cor];

  return (
    <div className={cn('flex items-center gap-2 rounded-lg border p-2.5', paleta.bg, paleta.border)}>
      <Icone size={16} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-base font-bold leading-none', paleta.text)}>{valor}</span>
        <span className="truncate text-[0.5625rem] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

function CodigoCopiado({ codigo, children }: { codigo: string; children: React.ReactNode }) {
  const [copiado, setCopiado] = useState(false);
  function copiar() {
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    toast.success(`Código ${codigo} copiado`);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copiar}
      title={`Copiar ${codigo}`}
      className="group flex items-center gap-1 text-left transition hover:text-accent"
    >
      {children}
      <span className={cn('opacity-0 transition-opacity group-hover:opacity-100', copiado && 'opacity-100')}>
        {copiado ? <Check size={10} className="text-a" /> : <Copy size={10} />}
      </span>
    </button>
  );
}

function LinhaSubAtivo({ sub }: { sub: SubAtivo }) {
  const Icone = iconePorTipo(sub.tipo);
  return (
    <tr className="group border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5">
      <td className="px-3 py-2.5">
        <CodigoCopiado codigo={sub.codigo}>
          <span className="font-mono text-[0.6875rem] font-bold text-text">{sub.codigo}</span>
        </CodigoCopiado>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <Icone size={12} className="shrink-0 text-text-ter" />
          <span className="truncate text-[0.71875rem] text-text">{sub.tipo ?? '—'}</span>
        </div>
      </td>
      <td className="max-w-[180px] px-3 py-2.5 text-[0.6875rem] text-text-sec">
        <div className="truncate">
          {sub.marca ?? '—'}
          {sub.modelo && (<><span className="mx-0.5 text-text-ter">/</span>{sub.modelo}</>)}
        </div>
      </td>
      <td className="px-3 py-2.5"><BadgeClasse classe={sub.classe} /></td>
      <td className="px-3 py-2.5"><PillDisponibilidade disponivel={sub.disponivel} /></td>
    </tr>
  );
}

function CardSubAtivo({ sub }: { sub: SubAtivo }) {
  const Icone = iconePorTipo(sub.tipo);
  return (
    <div className={cn('flex flex-col gap-2 rounded-lg border-2 border-border bg-card p-3', 'transition-all duration-150 hover:-translate-y-0.5 hover:border-accent hover:shadow-md')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subcard">
            <Icone size={16} className="text-text-sec" />
          </div>
          <CodigoCopiado codigo={sub.codigo}>
            <span className="font-mono text-[0.75rem] font-bold text-text">{sub.codigo}</span>
          </CodigoCopiado>
        </div>
        <BadgeClasse classe={sub.classe} />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="truncate text-[0.75rem] font-medium text-text">{sub.tipo ?? 'Sem tipo'}</span>
        <span className="truncate text-[0.65625rem] text-text-sec">
          {sub.marca ?? '—'}{sub.modelo && ` / ${sub.modelo}`}
        </span>
      </div>
      <div className="flex items-center justify-between border-t border-border-sub pt-2">
        <PillDisponibilidade disponivel={sub.disponivel} />
        {sub.status && <span className="truncate text-[0.59375rem] text-text-ter">{sub.status}</span>}
      </div>
    </div>
  );
}

function EmptyState({ temFiltro, onLimpar }: { temFiltro: boolean; onLimpar: () => void }) {
  if (temFiltro) {
    return (
      <div className="flex flex-col items-center gap-3 p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subcard">
          <Search size={22} className="text-text-ter" />
        </div>
        <div>
          <p className="text-sm font-medium text-text">Nenhum resultado</p>
          <p className="mt-0.5 text-[0.71875rem] text-text-ter">Nenhum sub-ativo bate com os filtros aplicados</p>
        </div>
        <button type="button" onClick={onLimpar} className="mt-1 rounded border border-border px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover">
          Limpar filtros
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subcard">
        <Package size={22} className="text-text-ter" />
      </div>
      <div>
        <p className="text-sm font-medium text-text">Nenhum sub-ativo</p>
        <p className="mt-0.5 text-[0.71875rem] text-text-ter">Este ativo ainda não tem sub-ativos cadastrados</p>
      </div>
    </div>
  );
}

function SkeletonLinha() {
  return (
    <tr className="border-b border-border-sub">
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-hover" />
        </td>
      ))}
    </tr>
  );
}

export function SubAtivosDoAtivoDrawer({ ativoCodigo, aberto, onFechar }: Props) {
  const [page, setPage] = useState(1);
  const [busca, setBusca] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const [filtroClasse, setFiltroClasse] = useState<Classe | 'todas'>('todas');
  const [filtroDisp, setFiltroDisp] = useState<'todos' | 'disp' | 'indisp'>('todos');
  const [ordem, setOrdem] = useState<Ordem>('codigo');
  const [view, setView] = useState<ViewMode>('lista');
  const pageSize = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['sub-ativos-por-ativo', ativoCodigo, page],
    queryFn: () =>
      apiFetch<RespostaLista>('/sub-ativos', {
        query: { ativo: ativoCodigo, page, pageSize },
      }),
    enabled: aberto,
    staleTime: 10_000,
  });

  useEffect(() => {
    const t = setTimeout(() => setBuscaDebounced(busca), 300);
    return () => clearTimeout(t);
  }, [busca]);

  useEffect(() => {
    if (!aberto) {
      setPage(1);
      setBusca('');
      setBuscaDebounced('');
      setFiltroClasse('todas');
      setFiltroDisp('todos');
      setOrdem('codigo');
    }
  }, [aberto]);

  useEffect(() => {
    setPage(1);
  }, [buscaDebounced, filtroClasse, filtroDisp, ordem]);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const stats = useMemo(() => {
    const disponiveis = items.filter((s) => s.disponivel).length;
    const indisponiveis = items.length - disponiveis;
    const criticos = items.filter((s) => s.classe === 'D').length;
    const contagemClasse: Record<Classe, number> = { A: 0, B: 0, C: 0, D: 0, ND: 0 };
    items.forEach((s) => { contagemClasse[s.classe]++; });
    return { disponiveis, indisponiveis, criticos, contagemClasse };
  }, [items]);

  const filtrados = useMemo(() => {
    let lista = items;
    const termo = buscaDebounced.trim().toLowerCase();
    if (termo) {
      lista = lista.filter((s) => {
        const alvo = `${s.codigo} ${s.tipo ?? ''} ${s.marca ?? ''} ${s.modelo ?? ''} ${s.status ?? ''} ${s.observacoes ?? ''}`.toLowerCase();
        return alvo.includes(termo);
      });
    }
    if (filtroClasse !== 'todas') lista = lista.filter((s) => s.classe === filtroClasse);
    if (filtroDisp === 'disp') lista = lista.filter((s) => s.disponivel);
    else if (filtroDisp === 'indisp') lista = lista.filter((s) => !s.disponivel);

    const sorted = [...lista];
    if (ordem === 'codigo') sorted.sort((a, b) => a.codigo.localeCompare(b.codigo));
    else if (ordem === 'classe') sorted.sort((a, b) => CLASSES_ORDEM[a.classe] - CLASSES_ORDEM[b.classe]);
    else if (ordem === 'disponibilidade') sorted.sort((a, b) => Number(b.disponivel) - Number(a.disponivel));
    return sorted;
  }, [items, buscaDebounced, filtroClasse, filtroDisp, ordem]);

  const temFiltro = !!busca || filtroClasse !== 'todas' || filtroDisp !== 'todos' || ordem !== 'codigo';

  function limparFiltros() {
    setBusca('');
    setBuscaDebounced('');
    setFiltroClasse('todas');
    setFiltroDisp('todos');
    setOrdem('codigo');
  }

  const totalPaginas = Math.max(1, Math.ceil(total / pageSize));
  const inicio = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const fim = Math.min(page * pageSize, total);

  return (
    <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-border px-5 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Package size={16} className="text-accent" />
            <h2 className="text-base font-bold text-text">Sub-ativos de {ativoCodigo}</h2>
          </div>
          <p className="mt-0.5 text-[0.6875rem] text-text-sec">
            {total} sub-ativo{total !== 1 ? 's' : ''} vinculado{total !== 1 ? 's' : ''}
            {temFiltro && ` · ${filtrados.length} nesta visualização`}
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

      {/* Stats */}
      {!isLoading && items.length > 0 && (
        <div className="grid grid-cols-2 gap-2 border-b border-border bg-card px-5 py-3 sm:grid-cols-4">
          <StatCard label="Total" valor={total} cor="neutro" icone={Package} />
          <StatCard label="Disponíveis" valor={stats.disponiveis} cor="bom" icone={Check} />
          <StatCard label="Indisponíveis" valor={stats.indisponiveis} cor={stats.indisponiveis > 0 ? 'ruim' : 'neutro'} icone={PackageX} />
          <StatCard label="Críticos (D)" valor={stats.criticos} cor={stats.criticos > 0 ? 'alerta' : 'neutro'} icone={AlertTriangle} />
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col gap-2 border-b border-border bg-subcard px-5 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex min-w-[180px] flex-1 items-center gap-2 rounded border border-border bg-card px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
            <Search size={13} className="shrink-0 text-text-ter" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por código, tipo, marca, modelo..."
              className="min-w-0 flex-1 border-none bg-transparent text-[0.75rem] text-text outline-none placeholder:text-text-ter"
            />
            {busca && (
              <button type="button" onClick={() => setBusca('')} className="flex h-4 w-4 items-center justify-center rounded-full bg-border text-[0.5625rem] text-text-sec hover:bg-text-ter hover:text-white" aria-label="Limpar busca">
                <X size={9} />
              </button>
            )}
          </div>

          <div className="flex items-center rounded border border-border bg-card p-0.5">
            <button type="button" onClick={() => setView('lista')} title="Visualizar como lista" className={cn('flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded transition', view === 'lista' ? 'bg-accent text-white' : 'text-text-sec hover:bg-hover')}>
              <List size={13} />
            </button>
            <button type="button" onClick={() => setView('grid')} title="Visualizar como grade" className={cn('flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded transition', view === 'grid' ? 'bg-accent text-white' : 'text-text-sec hover:bg-hover')}>
              <LayoutGrid size={13} />
            </button>
          </div>

          {temFiltro && (
            <button type="button" onClick={limparFiltros} className="flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:border-d hover:bg-d hover:text-white">
              <X size={11} /> Limpar
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
            <Filter size={10} /> Classe
          </span>
          {CLASSES_FILTRO.map((c) => {
            const ativa = filtroClasse === c;
            const label = c === 'todas' ? 'Todas' : LABELS_CLASSE[c];
            const count = c === 'todas' ? items.length : stats.contagemClasse[c as Classe];
            return (
              <button
                key={c}
                type="button"
                onClick={() => setFiltroClasse(c)}
                className={cn('flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.65625rem] font-semibold transition', ativa ? 'border-accent bg-accent text-white' : 'border-border bg-card text-text-sec hover:border-accent/50 hover:bg-accent-soft')}
              >
                {label}
                <span className={cn('rounded-full px-1 text-[0.5625rem]', ativa ? 'bg-white/20 text-white' : 'bg-border text-text-ter')}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">Disp.</span>
            {(['todos', 'disp', 'indisp'] as const).map((d) => (
              <button key={d} type="button" onClick={() => setFiltroDisp(d)} className={cn('rounded-full border px-2 py-0.5 text-[0.65625rem] font-semibold transition', filtroDisp === d ? 'border-accent bg-accent text-white' : 'border-border bg-card text-text-sec hover:border-accent/50')}>
                {d === 'todos' ? 'Todos' : d === 'disp' ? 'Sim' : 'Não'}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1">
            <ArrowUpDown size={11} className="text-text-ter" />
            <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} className="rounded border border-border bg-card px-2 py-1 text-[0.6875rem] font-medium text-text outline-none focus:border-accent" style={{ colorScheme: 'light dark' }}>
              <option value="codigo">Código (A-Z)</option>
              <option value="classe">Classe (D→A)</option>
              <option value="disponibilidade">Disponibilidade</option>
            </select>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <table className="w-full border-collapse text-xs">
            <tbody>{Array.from({ length: 5 }).map((_, i) => (<SkeletonLinha key={i} />))}</tbody>
          </table>
        )}
        {!isLoading && items.length === 0 && (<EmptyState temFiltro={false} onLimpar={limparFiltros} />)}
        {!isLoading && items.length > 0 && filtrados.length === 0 && (<EmptyState temFiltro={true} onLimpar={limparFiltros} />)}
        {!isLoading && filtrados.length > 0 && view === 'lista' && (
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-subcard">
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Código</th>
                <th className="px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Tipo</th>
                <th className="px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Marca/Modelo</th>
                <th className="px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Classe</th>
                <th className="px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-text-sec">Disponibilidade</th>
              </tr>
            </thead>
            <tbody>{filtrados.map((s) => (<LinhaSubAtivo key={s.id} sub={s} />))}</tbody>
          </table>
        )}
        {!isLoading && filtrados.length > 0 && view === 'grid' && (
          <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtrados.map((s) => (<CardSubAtivo key={s.id} sub={s} />))}
          </div>
        )}
      </div>

      {/* Footer */}
      {total > pageSize && (
        <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2.5">
          <span className="text-[0.6875rem] text-text-sec">
            Mostrando <strong className="text-text">{inicio}</strong>–<strong className="text-text">{fim}</strong> de <strong className="text-text">{total}</strong>
          </span>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded border border-border bg-card text-text-sec transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronLeft size={14} />
            </button>
            <span className="px-2 text-[0.6875rem] text-text-sec">Página <strong className="text-text">{page}</strong> de <strong className="text-text">{totalPaginas}</strong></span>
            <button type="button" onClick={() => setPage((p) => Math.min(totalPaginas, p + 1))} disabled={page >= totalPaginas} className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded border border-border bg-card text-text-sec transition hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40">
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </AnimatedModal>
  );
}