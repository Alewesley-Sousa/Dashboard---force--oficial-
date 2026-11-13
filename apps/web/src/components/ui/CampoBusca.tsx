import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { filtrarSugestoes, partirDestaque, type Sugestao } from '@/lib/sugestoes-busca';

type Props = {
  valor: string;
  onChange: (valor: string) => void;
  placeholder: string;
  /** Todos os valores possíveis (veja `montarSugestoes`). O componente filtra e ordena. */
  sugestoes?: Sugestao[];
  limite?: number;
  className?: string;
};

/**
 * Campo de busca com sugestões enquanto digita (combobox acessível).
 * - As sugestões usam `useDeferredValue`: digitar nunca espera o cálculo/renderização da lista.
 * - Setas navegam, Enter aplica a sugestão destacada, Esc fecha, clique/toque fora fecha.
 * - O painel é pequeno (até 6 itens), fica logo abaixo do campo e rola se faltar espaço.
 */
export function CampoBusca({ valor, onChange, placeholder, sugestoes = [], limite = 6, className }: Props) {
  const id = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(-1);

  const termo = useDeferredValue(valor);
  const itens = useMemo(() => filtrarSugestoes(sugestoes, termo, limite), [sugestoes, termo, limite]);
  const visivel = aberto && valor.trim() !== '' && itens.length > 0;

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  function escolher(s: Sugestao) {
    onChange(s.texto);
    setAberto(false);
    setDestaque(-1);
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      if (visivel) {
        e.preventDefault();
        setAberto(false);
      }
      return;
    }
    if (!visivel) {
      if (e.key === 'ArrowDown' && itens.length > 0) {
        e.preventDefault();
        setAberto(true);
      }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const passo = e.key === 'ArrowDown' ? 1 : -1;
      setDestaque((d) => (d + passo + itens.length) % itens.length);
    } else if (e.key === 'Enter' && destaque >= 0) {
      e.preventDefault();
      escolher(itens[destaque]!);
    }
  }

  return (
    <div
      ref={raiz}
      className={cn(
        'relative flex min-w-[12.5rem] flex-1 items-center gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20',
        className,
      )}
    >
      <Search size={14} className="shrink-0 text-text-ter" />
      <input
        type="text"
        role="combobox"
        aria-expanded={visivel}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={visivel && destaque >= 0 ? `${id}-${destaque}` : undefined}
        autoComplete="off"
        value={valor}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setAberto(true);
          setDestaque(-1);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={aoTeclar}
        className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
      />
      {valor && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setAberto(false);
          }}
          aria-label="Limpar busca"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-ter transition hover:bg-hover hover:text-text pointer-coarse:h-9 pointer-coarse:w-9"
        >
          <X size={13} />
        </button>
      )}

      {visivel && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          aria-label="Sugestões"
          className="absolute inset-x-0 top-[calc(100%+0.25rem)] z-40 max-h-[min(15rem,45dvh)] overflow-y-auto rounded-lg border border-border bg-card p-1 shadow-lg"
        >
          {itens.map((s, i) => {
            const [antes, casa, depois] = partirDestaque(s.texto, valor);
            return (
              <li
                key={`${s.categoria}:${s.texto}`}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === destaque}
                // mouseDown (não click) para o input não perder o foco antes da escolha
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => escolher(s)}
                onPointerEnter={() => setDestaque(i)}
                className={cn(
                  'flex min-h-8 cursor-pointer items-center justify-between gap-3 rounded px-2 py-1 text-xs pointer-coarse:min-h-11',
                  i === destaque ? 'bg-accent-soft' : 'hover:bg-hover',
                )}
              >
                <span className="min-w-0 truncate text-text-sec">
                  {antes}
                  <strong className="font-bold text-text">{casa}</strong>
                  {depois}
                </span>
                <span className="shrink-0 text-[0.5625rem] font-semibold uppercase tracking-wider text-text-ter">
                  {s.categoria}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
