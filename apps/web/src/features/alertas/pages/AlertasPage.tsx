import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CheckCircle2, Clock, Download, Search, Settings, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { ROTULO_SEVERIDADE, type Severidade } from '@force/shared';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import {
  linhasDe,
  paraCsv,
  useCentralAlertas,
  useDarBaixa,
  useDesfazerBaixa,
  type EstadoItem,
  type LinhaCentral,
} from '../hooks/useCentralAlertas';

type FiltroEstado = EstadoItem | 'todos';

const ESTADOS: Array<{ id: FiltroEstado; label: string }> = [
  { id: 'pendente', label: 'Pendentes' },
  { id: 'adiado', label: 'Adiados' },
  { id: 'tratado', label: 'Tratados' },
  { id: 'todos', label: 'Todos' },
];

const COR_SEVERIDADE: Record<Severidade, string> = {
  info: 'bg-accent/10 text-accent',
  atencao: 'bg-c/10 text-[#8F6D2E]',
  critico: 'bg-d/10 text-d',
};

function formatarData(iso: string | null): string {
  if (!iso) return '';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

function erro(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Não foi possível concluir a ação';
}

export function AlertasPage() {
  const { data, isLoading, isError } = useCentralAlertas();
  const baixa = useDarBaixa();
  const desfazer = useDesfazerBaixa();

  const [estado, setEstado] = useState<FiltroEstado>('pendente');
  const [alertaId, setAlertaId] = useState<number | 'todos'>('todos');
  const [busca, setBusca] = useState('');

  const todas = useMemo(() => linhasDe(data?.alertas ?? []), [data]);
  const contagem = useMemo(() => {
    const c = { pendente: 0, adiado: 0, tratado: 0, todos: todas.length };
    for (const l of todas) c[l.estado] += 1;
    return c;
  }, [todas]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return todas.filter(
      (l) =>
        (estado === 'todos' || l.estado === estado) &&
        (alertaId === 'todos' || l.alerta.id === alertaId) &&
        (!q || l.item.toLowerCase().includes(q) || l.mensagem.toLowerCase().includes(q)),
    );
  }, [todas, estado, alertaId, busca]);

  function exportar() {
    const blob = new Blob([paraCsv(visiveis)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `central-de-alertas-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function adiar(l: LinhaCentral, dias: number) {
    baixa.mutate(
      { alertaId: l.alerta.id, item: l.item, tipo: 'adiado', dias },
      {
        onSuccess: () => toast.success(`${l.item} adiado por ${dias} ${dias === 1 ? 'dia' : 'dias'}`),
        onError: (e) => toast.error(erro(e)),
      },
    );
  }

  function tratar(l: LinhaCentral) {
    baixa.mutate(
      { alertaId: l.alerta.id, item: l.item, tipo: 'tratado' },
      {
        onSuccess: () => toast.success(`${l.item} marcado como tratado`),
        onError: (e) => toast.error(erro(e)),
      },
    );
  }

  function voltar(l: LinhaCentral) {
    desfazer.mutate(
      { alertaId: l.alerta.id, item: l.item },
      { onError: (e) => toast.error(erro(e)) },
    );
  }

  const semAlertas = !isLoading && !isError && (data?.alertas.length ?? 0) === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-[1rem] font-bold text-text">
            <BellRing size={16} /> Central de alertas
          </h1>
          <p className="text-[0.6875rem] text-text-sec">
            Tudo que os seus alertas estão pegando agora. Adie ou marque como tratado para tirar do sino.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/configuracoes?aba=alertas"
            className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover"
          >
            <Settings size={12} /> Gerenciar alertas
          </Link>
          <button
            type="button"
            onClick={exportar}
            disabled={visiveis.length === 0}
            className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
          >
            <Download size={12} /> Exportar CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {ESTADOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setEstado(s.id)}
              className={cn(
                'rounded-full border px-3 py-1 text-[0.6875rem] font-semibold transition',
                estado === s.id
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border text-text-sec hover:bg-hover',
              )}
            >
              {s.label} <span className="opacity-70">{contagem[s.id]}</span>
            </button>
          ))}
        </div>
        <select
          value={alertaId}
          onChange={(ev) => setAlertaId(ev.target.value === 'todos' ? 'todos' : Number(ev.target.value))}
          className="max-w-full rounded border border-border bg-card px-2 py-1.5 text-[0.6875rem] text-text outline-none focus:border-accent"
          aria-label="Filtrar por alerta"
        >
          <option value="todos">Todos os alertas</option>
          {data?.alertas.map((a) => (
            <option key={a.id} value={a.id}>{a.nome}</option>
          ))}
        </select>
        <label className="flex w-full items-center gap-1.5 rounded border border-border bg-card px-2 py-1.5 text-text-sec focus-within:border-accent sm:w-auto">
          <Search size={12} />
          <input
            value={busca}
            onChange={(ev) => setBusca(ev.target.value)}
            placeholder="Buscar item ou mensagem"
            className="min-w-0 flex-1 bg-transparent text-[0.6875rem] text-text outline-none sm:w-48 sm:flex-none"
          />
        </label>
      </div>

      {isLoading && <div className="text-[0.75rem] text-text-sec">Carregando…</div>}
      {isError && <div className="text-[0.75rem] text-d">Não foi possível carregar a central.</div>}

      {semAlertas && (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-[0.75rem] text-text-sec">
          Você ainda não tem alertas ativos.{' '}
          <Link to="/configuracoes?aba=alertas" className="font-semibold text-accent hover:underline">
            Criar o primeiro
          </Link>
        </div>
      )}

      {!isLoading && !isError && !semAlertas && visiveis.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-10 text-center">
          <CheckCircle2 size={28} className="text-a" />
          <div className="text-[0.8125rem] font-semibold text-text">
            {estado === 'pendente' ? 'Tudo em dia' : 'Nada por aqui'}
          </div>
          <div className="text-[0.6875rem] text-text-sec">
            {estado === 'pendente'
              ? 'Nenhum item pendente nos seus alertas.'
              : 'Nenhum item com esses filtros.'}
          </div>
        </div>
      )}

      {visiveis.length > 0 && (
        <ul className="flex flex-col divide-y divide-border-sub overflow-hidden rounded-xl border border-border bg-card">
          {visiveis.map((l) => (
            <li key={`${l.alerta.id}:${l.item}`} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
              <span className={cn('rounded px-1.5 py-0.5 text-[0.59375rem] font-bold uppercase', COR_SEVERIDADE[l.alerta.severidade])}>
                {ROTULO_SEVERIDADE[l.alerta.severidade]}
              </span>
              <div className="min-w-0 flex-1">
                <div className={cn('truncate text-[0.75rem] font-semibold text-text', l.estado !== 'pendente' && 'opacity-60')}>
                  {l.mensagem}
                </div>
                <div className="text-[0.625rem] text-text-ter">
                  {l.alerta.nome} ·{' '}
                  <Link to={l.alerta.href} className="hover:text-accent hover:underline">
                    ver {l.alerta.plural}
                  </Link>
                  {l.estado === 'adiado' && ` · volta em ${formatarData(l.ate)}`}
                  {l.estado === 'tratado' && ' · tratado'}
                </div>
              </div>
              {l.estado === 'pendente' ? (
                <div className="flex items-center gap-1">
                  <span className="flex items-center gap-1 text-[0.625rem] text-text-ter"><Clock size={11} /> Adiar</span>
                  {(data?.adiar_dias ?? [1, 7, 30]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => adiar(l, d)}
                      disabled={baixa.isPending}
                      className="rounded border border-border px-1.5 py-0.5 text-[0.625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
                    >
                      {d}d
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => tratar(l)}
                    disabled={baixa.isPending}
                    className="ml-1 flex items-center gap-1 rounded bg-a/15 px-2 py-0.5 text-[0.625rem] font-semibold text-a transition hover:bg-a/25 disabled:opacity-40"
                  >
                    <CheckCircle2 size={11} /> Já tratei
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => voltar(l)}
                  disabled={desfazer.isPending}
                  className="flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[0.625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
                >
                  <Undo2 size={11} /> Desfazer
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
