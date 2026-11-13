import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, LayoutGrid, List, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ENDPOINTS, MODULOS, idDe, type Metodo } from './api-docs/catalogo';
import { EndpointCard } from './api-docs/EndpointCard';
import { COR_METODO } from './api-docs/estilos';
import { useFlip } from './api-docs/use-flip';

const METODOS: Metodo[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function ApiDocs({ onVoltar }: { onVoltar: () => void }) {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3001';
  const [modo, setModo] = useState<'grid' | 'list'>('grid');
  const [aberto, setAberto] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [metodo, setMetodo] = useState<Metodo | null>(null);
  const [copiouBase, setCopiouBase] = useState(false);

  const areaRef = useRef<HTMLDivElement>(null);
  const capturar = useFlip(areaRef, modo);

  function trocarModo(novo: 'grid' | 'list') {
    if (novo === modo) return;
    capturar(); // guarda as posições ANTES de mudar o layout
    setModo(novo);
  }

  const filtrados = useMemo(() => {
    const q = normalizar(busca.trim());
    return ENDPOINTS.filter((e) => {
      if (metodo && e.metodo !== metodo) return false;
      if (!q) return true;
      return normalizar(`${e.metodo} ${e.rota} ${e.resumo} ${e.desc ?? ''} ${e.modulo}`).includes(q);
    });
  }, [busca, metodo]);

  const porModulo = useMemo(
    () => MODULOS.map((m) => ({ modulo: m, itens: filtrados.filter((e) => e.modulo === m) })).filter((g) => g.itens.length > 0),
    [filtrados],
  );

  const contagemMetodo = useMemo(() => {
    const c = {} as Record<Metodo, number>;
    for (const m of METODOS) c[m] = ENDPOINTS.filter((e) => e.metodo === m).length;
    return c;
  }, []);

  async function copiarBase() {
    try {
      await navigator.clipboard.writeText(base);
      setCopiouBase(true);
      setTimeout(() => setCopiouBase(false), 1500);
    } catch {
      /* clipboard bloqueado */
    }
  }

  const temFiltro = busca.trim() !== '' || metodo !== null;

  return (
    <div className="flex flex-col gap-3">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onVoltar}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover hover:text-accent"
          >
            <ArrowLeft size={12} /> Voltar
          </button>
          <div>
            <h2 className="text-[0.8125rem] font-bold leading-tight text-text">Documentação da API</h2>
            <p className="text-[0.625rem] text-text-ter">{ENDPOINTS.length} rotas em {MODULOS.length} áreas · teste as de leitura aqui mesmo</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void copiarBase()}
          title="Copiar endereço base"
          className="flex items-center gap-2 rounded-lg border border-border-sub bg-subcard px-2.5 py-1.5 text-left transition hover:border-accent"
        >
          <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">Base</span>
          <code className="font-mono text-[0.65625rem] text-text">{base}</code>
          {copiouBase ? <Check size={11} className="text-[#376F51]" /> : <Copy size={11} className="text-text-ter" />}
        </button>
      </div>

      {/* Barra de busca e filtros */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-sm">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent">
          <Search size={12} className="shrink-0 text-text-ter" />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar rota, descrição ou área (ex.: pneus, restaurar, /backup)…"
            className="min-w-0 flex-1 border-none bg-transparent text-[0.6875rem] text-text outline-none placeholder:text-text-ter"
          />
          {busca && (
            <button type="button" onClick={() => setBusca('')} aria-label="Limpar busca" className="text-text-ter hover:text-text">
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {METODOS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMetodo(metodo === m ? null : m)}
              aria-pressed={metodo === m}
              className={cn(
                'rounded-full border px-2 py-0.5 text-[0.59375rem] font-bold transition',
                metodo === m ? `${COR_METODO[m]} border-current` : 'border-border text-text-sec hover:bg-hover',
              )}
            >
              {m} <span className="font-normal opacity-70">{contagemMetodo[m]}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center rounded border border-border-sub bg-subcard p-0.5">
          <button
            type="button"
            onClick={() => trocarModo('grid')}
            title="Grade"
            aria-pressed={modo === 'grid'}
            className={cn('flex h-6 w-6 items-center justify-center rounded transition', modo === 'grid' ? 'bg-accent/15 text-accent' : 'text-text-ter hover:text-text')}
          >
            <LayoutGrid size={12} />
          </button>
          <button
            type="button"
            onClick={() => trocarModo('list')}
            title="Lista"
            aria-pressed={modo === 'list'}
            className={cn('flex h-6 w-6 items-center justify-center rounded transition', modo === 'list' ? 'bg-accent/15 text-accent' : 'text-text-ter hover:text-text')}
          >
            <List size={12} />
          </button>
        </div>
      </div>

      {temFiltro && (
        <div className="flex items-center justify-between px-1 text-[0.65625rem] text-text-sec">
          <span>{filtrados.length} de {ENDPOINTS.length} rotas</span>
          <button type="button" onClick={() => { setBusca(''); setMetodo(null); }} className="font-semibold text-accent hover:underline">
            Limpar filtros
          </button>
        </div>
      )}

      {/* Rotas por área */}
      <div ref={areaRef} className="flex flex-col gap-5">
        {porModulo.map((g) => (
          <section key={g.modulo} className="flex flex-col gap-2">
            <div className="flex items-center gap-2 px-1">
              <h3 className="text-[0.6875rem] font-bold uppercase tracking-wider text-text">{g.modulo}</h3>
              <span className="rounded-full bg-border px-1.5 text-[0.5625rem] font-bold text-text-sec">{g.itens.length}</span>
              <div className="h-px flex-1 bg-border-sub" />
            </div>
            <div
              className={cn(
                'grid items-start gap-2',
                modo === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1',
              )}
            >
              {g.itens.map((ep) => {
                const id = idDe(ep);
                const estaAberto = aberto === id;
                return (
                  <div
                    key={id}
                    data-flip-id={id}
                    className={estaAberto && modo === 'grid' ? 'sm:col-span-2 lg:col-span-3' : undefined}
                  >
                    <EndpointCard
                      ep={ep}
                      base={base}
                      mode={modo}
                      aberto={estaAberto}
                      onToggle={() => setAberto(estaAberto ? null : id)}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {porModulo.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card py-10 text-center">
            <Search size={20} className="text-text-ter" />
            <p className="text-[0.71875rem] font-semibold text-text">Nenhuma rota encontrada</p>
            <p className="text-[0.65625rem] text-text-sec">Tente outra palavra ou remova o filtro de método.</p>
            <button
              type="button"
              onClick={() => { setBusca(''); setMetodo(null); }}
              className="rounded-md border border-border px-2.5 py-1 text-[0.65625rem] font-semibold text-accent hover:bg-hover"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
