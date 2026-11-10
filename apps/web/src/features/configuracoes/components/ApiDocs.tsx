import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ExternalLink,
  LayoutGrid,
  List,
  Copy,
  Check,
  ChevronDown,
  Code2,
  X,
} from 'lucide-react';
import { ConfigCard } from './ConfigCard';
import { cn } from '@/lib/utils';

type Endpoint = {
  metodo: 'GET' | 'POST' | 'PUT' | 'DELETE';
  rota: string;
  desc: string;
  query?: Record<string, string>;
  body?: Record<string, string>;
  retorno?: string;
  exemploResposta?: unknown;
};

const ENDPOINTS: Endpoint[] = [
  {
    metodo: 'GET',
    rota: '/health',
    desc: 'Healthcheck do servidor',
    retorno: '{ status: "ok" }',
    exemploResposta: { status: 'ok', uptime: 12345, timestamp: '2026-11-04T12:00:00Z' },
  },
  {
    metodo: 'GET',
    rota: '/ativos',
    desc: 'Listar ativos',
    query: { page: 'number', limit: 'number' },
    exemploResposta: {
      data: [
        { id: 'a1', codigo: 'AT-001', nome: 'Trator John Deere', status: 'ativo' },
        { id: 'a2', codigo: 'AT-002', nome: 'Colheitadeira', status: 'manutencao' },
      ],
      total: 2,
      page: 1,
      limit: 20,
    },
  },
  {
    metodo: 'GET',
    rota: '/sub-ativos',
    desc: 'Listar sub-ativos',
    exemploResposta: {
      data: [{ id: 's1', ativoId: 'a1', tipo: 'implemento', nome: 'Grade Aradora' }],
      total: 1,
    },
  },
  {
    metodo: 'GET',
    rota: '/pneus',
    desc: 'Listar pneus',
    exemploResposta: {
      data: [{ id: 'p1', medida: '18.4-34', marca: 'Michelin', sulco: 12.5 }],
      total: 1,
    },
  },
  {
    metodo: 'GET',
    rota: '/eventos',
    desc: 'Listar eventos',
    query: { from: 'ISO date', to: 'ISO date' },
    exemploResposta: {
      data: [
        { id: 'e1', tipo: 'manutencao', ativoId: 'a1', data: '2026-11-01T08:00:00Z' },
      ],
      total: 1,
    },
  },
  {
    metodo: 'GET',
    rota: '/dashboard/kpis',
    desc: 'KPIs agregados',
    exemploResposta: {
      totalAtivos: 42,
      ativosEmManutencao: 3,
      pneusBaixos: 7,
      eventosUltimos30d: 128,
    },
  },
  {
    metodo: 'POST',
    rota: '/imports/tudo',
    desc: 'Importar planilha',
    body: { file: 'File (multipart/form-data)' },
    retorno: '{ importados: number, erros: string[] }',
    exemploResposta: {
      importados: 128,
      erros: ['Linha 15: código duplicado', 'Linha 42: data inválida'],
    },
  },
];

export function ApiDocs({ onVoltar }: { onVoltar: () => void }) {
  const base = (import.meta.env.VITE_API_URL as string) ?? 'http://localhost:3001';
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [respostaAberta, setRespostaAberta] = useState<Endpoint | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between rounded-lg border border-border-sub bg-subcard px-3 py-2">
        <button
          type="button"
          onClick={onVoltar}
          className="flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-semibold text-text-sec transition hover:bg-card hover:text-accent"
        >
          <ArrowLeft size={12} />
          Voltar
        </button>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-text">Documentação da API</span>
          <div className="flex items-center rounded border border-border-sub bg-card p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Visualização em grade"
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded transition',
                viewMode === 'grid' ? 'bg-accent/15 text-accent' : 'text-text-ter hover:text-text',
              )}
            >
              <LayoutGrid size={11} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title="Visualização em lista"
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded transition',
                viewMode === 'list' ? 'bg-accent/15 text-accent' : 'text-text-ter hover:text-text',
              )}
            >
              <List size={11} />
            </button>
          </div>
        </div>
      </div>

      <ConfigCard
        icone={ExternalLink}
        titulo="Rotas disponíveis"
        descricao={`${ENDPOINTS.length} endpoints — base ${base}`}
        cor="accent"
      >
        <EndpointsList
          endpoints={ENDPOINTS}
          base={base}
          mode={viewMode}
          expandedId={expandedId}
          setExpandedId={setExpandedId}
          onVerResposta={setRespostaAberta}
        />
      </ConfigCard>

      {createPortal(
        <ModalResposta
          ep={respostaAberta}
          base={base}
          onClose={() => setRespostaAberta(null)}
        />,
        document.body,
      )}
    </div>
  );
}

/* ============================================================
   Lista com FLIP animation entre grid ↔ list
   ============================================================ */

function EndpointsList({
  endpoints,
  base,
  mode,
  expandedId,
  setExpandedId,
  onVerResposta,
}: {
  endpoints: Endpoint[];
  base: string;
  mode: 'grid' | 'list';
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  onVerResposta: (ep: Endpoint) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Posições medidas ANTES da última mudança de layout.
  const prevRects = useRef<Map<string, DOMRect>>(new Map());

  // ─── FLIP · First ─────────────────────────────────────────
  // Roda em TODO commit. Guarda as posições atuais dos cards.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const next = new Map<string, DOMRect>();
    container.querySelectorAll<HTMLElement>('[data-ep-id]').forEach((n) => {
      next.set(n.dataset.epId!, n.getBoundingClientRect());
    });
    prevRects.current = next;
  });

  // ─── FLIP · Last + Invert + Play (via Element.animate) ───
  // Roda só quando `mode` muda (grid ↔ list).
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const nodes = container.querySelectorAll<HTMLElement>('[data-ep-id]');
    if (nodes.length === 0) return;

    nodes.forEach((n) => {
      const id = n.dataset.epId!;
      const prev = prevRects.current.get(id);
      if (!prev) return;

      // Last
      const next = n.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const dw = prev.width / next.width;
      const dh = prev.height / next.height;

      // Sem mudança relevante → ignora
      if (
        Math.abs(dx) < 1 &&
        Math.abs(dy) < 1 &&
        Math.abs(dw - 1) < 0.01 &&
        Math.abs(dh - 1) < 0.01
      ) {
        return;
      }

      // Invert + Play
      n.animate(
        [
          {
            transform: `translate(${dx}px, ${dy}px) scale(${dw}, ${dh})`,
            transformOrigin: 'top left',
          },
          {
            transform: 'translate(0, 0) scale(1, 1)',
            transformOrigin: 'top left',
          },
        ],
        {
          duration: 400,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'none',
        },
      );
    });
  }, [mode]);

  return (
    <div
      ref={containerRef}
      className={cn(
        // 👇 items-start: cada card respeita sua própria altura
        'grid items-start gap-2',
        mode === 'grid'
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1',
      )}
    >
      {endpoints.map((ep) => {
        const id = `${ep.metodo}-${ep.rota}`;
        const isOpen = expandedId === id;
        return (
          <div key={id} data-ep-id={id}>
            <EndpointCard
              ep={ep}
              base={base}
              mode={mode}
              isOpen={isOpen}
              onToggle={() => setExpandedId(isOpen ? null : id)}
              onVerResposta={() => onVerResposta(ep)}
            />
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   Item de endpoint
   ============================================================ */

function EndpointCard({
  ep,
  base,
  mode,
  isOpen,
  onToggle,
  onVerResposta,
}: {
  ep: Endpoint;
  base: string;
  mode: 'grid' | 'list';
  isOpen: boolean;
  onToggle: () => void;
  onVerResposta: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const urlCompleta = `${base}${ep.rota}`;
  const temExemplo = ep.exemploResposta !== undefined;

  async function copiar(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(urlCompleta);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* clipboard bloqueado */
    }
  }

  return (
    <div
      className={cn(
        'h-full rounded-lg border bg-subcard transition-colors',
        isOpen ? 'border-accent/40' : 'border-border-sub hover:border-border',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
      >
        <span
          className={cn(
            'w-10 shrink-0 rounded px-1 text-center text-[8.5px] font-bold',
            ep.metodo === 'GET' ? 'bg-a/15 text-[#376F51]' : 'bg-accent/15 text-accent',
          )}
        >
          {ep.metodo}
        </span>

        <code className="min-w-0 flex-1 truncate font-mono text-[10.5px] text-text">
          {ep.rota}
        </code>

        {mode === 'grid' && !isOpen && (
          <span className="shrink-0 truncate text-[9px] text-text-ter">{ep.desc}</span>
        )}

        <ChevronDown
          size={11}
          className={cn('shrink-0 text-text-ter transition-transform', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="border-t border-border-sub px-2.5 py-2">
          <p className="text-[10px] text-text-sec">{ep.desc}</p>

          <div className="mt-2 flex items-center gap-1.5 rounded border border-border-sub bg-card px-2 py-1">
            <span className="text-[8.5px] uppercase tracking-wider text-text-ter">URL</span>
            <code className="min-w-0 flex-1 truncate font-mono text-[9.5px] text-text">
              {urlCompleta}
            </code>
            <button
              type="button"
              onClick={copiar}
              title="Copiar URL"
              className="shrink-0 rounded p-0.5 text-text-ter transition hover:text-accent"
            >
              {copiado ? <Check size={10} className="text-[#376F51]" /> : <Copy size={10} />}
            </button>
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ep.query && (
              <div>
                <span className="text-[8.5px] uppercase tracking-wider text-text-ter">Query</span>
                <ul className="mt-0.5 font-mono text-[9px] text-text-sec">
                  {Object.entries(ep.query).map(([k, v]) => (
                    <li key={k}>
                      <span className="text-accent">{k}</span> — {v}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ep.body && (
              <div>
                <span className="text-[8.5px] uppercase tracking-wider text-text-ter">Body</span>
                <ul className="mt-0.5 font-mono text-[9px] text-text-sec">
                  {Object.entries(ep.body).map(([k, v]) => (
                    <li key={k}>
                      <span className="text-accent">{k}</span> — {v}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {ep.retorno && (
            <div className="mt-2">
              <span className="text-[8.5px] uppercase tracking-wider text-text-ter">Retorno</span>
              <code className="block truncate font-mono text-[9px] text-text-sec">
                {ep.retorno}
              </code>
            </div>
          )}

          {temExemplo && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onVerResposta();
              }}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded border border-accent/30 bg-accent/[0.06] px-2 py-1.5 text-[10px] font-semibold text-accent transition hover:border-accent hover:bg-accent/15"
            >
              <Code2 size={10} />
              Ver corpo da resposta
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Modal — renderizado via portal no document.body
   ============================================================ */

function ModalResposta({
  ep,
  base,
  onClose,
}: {
  ep: Endpoint | null;
  base: string;
  onClose: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const aberto = ep !== null;

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [aberto, onClose]);

  if (!ep) return null;

  const json = JSON.stringify(ep.exemploResposta, null, 2);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(json);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* */
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-border-sub px-3 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-[9px] font-bold',
                  ep.metodo === 'GET' ? 'bg-a/15 text-[#376F51]' : 'bg-accent/15 text-accent',
                )}
              >
                {ep.metodo}
              </span>
              <code className="truncate font-mono text-[11px] text-text">
                {base}
                {ep.rota}
              </code>
            </div>
            <p className="mt-0.5 text-[10px] text-text-ter">Corpo de exemplo da resposta</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded p-1 text-text-ter transition hover:bg-subcard hover:text-text"
            aria-label="Fechar"
          >
            <X size={14} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-3">
          <pre className="rounded border border-border-sub bg-subcard p-2.5 font-mono text-[9.5px] leading-relaxed text-text">
            {json}
          </pre>
        </div>

        <div className="flex items-center justify-end gap-1.5 border-t border-border-sub px-3 py-2">
          <button
            type="button"
            onClick={copiar}
            className="flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1 text-[10px] font-semibold text-text-sec transition hover:border-accent hover:text-accent"
          >
            {copiado ? (
              <>
                <Check size={10} className="text-[#376F51]" />
                Copiado
              </>
            ) : (
              <>
                <Copy size={10} />
                Copiar JSON
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-border bg-card px-2.5 py-1 text-[10px] font-semibold text-text-sec transition hover:bg-subcard"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}