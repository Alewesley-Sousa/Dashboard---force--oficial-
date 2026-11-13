import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type OpcaoSeletor<T extends string> = {
  id: T;
  label: string;
  descricao: string;
  icone: typeof Check;
  /** Classes completas (para o Tailwind enxergar): cor do ícone/texto, fundo do ícone e borda de destaque. */
  cor: string;
  bg: string;
  borda: string;
  /** Selo opcional à direita (ex.: contagem de linhas). */
  selo?: ReactNode;
};

type Props<T extends string> = {
  opcoes: OpcaoSeletor<T>[];
  valor: T;
  onChange: (valor: T) => void;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
};

/**
 * Seletor customizado e acessível (combobox + listbox) no lugar do <select> nativo.
 * Cada opção usa a própria cor; o botão assume a cor da opção escolhida.
 * Teclado: setas, Home/End, Enter/Espaço, Esc, Tab. Fecha ao tocar fora.
 */
export function SeletorLista<T extends string>({
  opcoes,
  valor,
  onChange,
  ariaLabel,
  disabled = false,
  className,
}: Props<T>) {
  const id = useId();
  const raiz = useRef<HTMLDivElement>(null);
  const indiceAtual = Math.max(0, opcoes.findIndex((o) => o.id === valor));
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(indiceAtual);
  const atual = opcoes[indiceAtual]!;
  const IconeAtual = atual.icone;

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  function abrir() {
    if (disabled) return;
    setDestaque(indiceAtual);
    setAberto(true);
  }

  function escolher(i: number) {
    onChange(opcoes[i]!.id);
    setAberto(false);
  }

  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!aberto) return abrir();
        const passo = e.key === 'ArrowDown' ? 1 : -1;
        setDestaque((d) => (d + passo + opcoes.length) % opcoes.length);
        break;
      }
      case 'Home':
        if (aberto) { e.preventDefault(); setDestaque(0); }
        break;
      case 'End':
        if (aberto) { e.preventDefault(); setDestaque(opcoes.length - 1); }
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (aberto) escolher(destaque);
        else abrir();
        break;
      case 'Escape':
        if (aberto) { e.preventDefault(); setAberto(false); }
        break;
      case 'Tab':
        setAberto(false);
        break;
    }
  }

  return (
    <div ref={raiz} className={cn('relative', className)}>
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-activedescendant={aberto ? `${id}-${opcoes[destaque]!.id}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={aoTeclar}
        className={cn(
          'flex min-h-14 w-full items-center gap-3 rounded-lg border-2 bg-card px-3 py-2 text-left shadow-sm transition-colors',
          atual.borda,
          disabled && 'cursor-not-allowed opacity-60',
        )}
      >
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-md', atual.bg, atual.cor)}>
          <IconeAtual size={17} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.8125rem] font-bold text-text">{atual.label}</span>
          <span className="block truncate text-[0.625rem] text-text-ter">{atual.descricao}</span>
        </span>
        <ChevronDown size={16} className={cn('shrink-0 text-text-ter transition-transform', aberto && 'rotate-180')} />
      </button>

      {aberto && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-50 max-h-[min(26rem,60dvh)] overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-2xl"
        >
          {opcoes.map((o, i) => {
            const Icone = o.icone;
            const selecionada = o.id === valor;
            return (
              <li
                key={o.id}
                id={`${id}-${o.id}`}
                role="option"
                aria-selected={selecionada}
                onClick={() => escolher(i)}
                onPointerEnter={() => setDestaque(i)}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-l-4 px-2.5 py-2 transition-colors',
                  o.borda,
                  selecionada ? o.bg : i === destaque ? 'bg-hover' : 'bg-transparent',
                )}
              >
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', o.bg, o.cor)}>
                  <Icone size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-[0.75rem] font-bold', selecionada ? o.cor : 'text-text')}>{o.label}</span>
                  <span className="block truncate text-[0.625rem] text-text-ter">{o.descricao}</span>
                </span>
                {o.selo}
                {selecionada && <Check size={15} className={cn('shrink-0', o.cor)} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
