import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ABAS, type Aba } from './abas-config';

type Props = {
  valor: Aba;
  onChange: (aba: Aba) => void;
};

/**
 * Seletor de seção para telas pequenas (listbox acessível, sem <select> nativo).
 * Cada opção usa a cor da aba; o botão assume a cor da aba escolhida.
 * Teclado: setas, Home/End, Enter/Espaço, Esc.
 */
export function SeletorAba({ valor, onChange }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const indiceAtual = ABAS.findIndex((a) => a.id === valor);
  const [destaque, setDestaque] = useState(indiceAtual);
  const raiz = useRef<HTMLDivElement>(null);
  const atual = ABAS[indiceAtual]!;
  const IconeAtual = atual.icone;

  // fecha ao tocar fora
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  function abrir() {
    setDestaque(indiceAtual);
    setAberto(true);
  }

  function escolher(i: number) {
    onChange(ABAS[i]!.id);
    setAberto(false);
  }

  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>) {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!aberto) return abrir();
        const passo = e.key === 'ArrowDown' ? 1 : -1;
        setDestaque((d) => (d + passo + ABAS.length) % ABAS.length);
        break;
      }
      case 'Home':
        if (aberto) { e.preventDefault(); setDestaque(0); }
        break;
      case 'End':
        if (aberto) { e.preventDefault(); setDestaque(ABAS.length - 1); }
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
    <div ref={raiz} className="relative lg:hidden">
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={`${id}-lista`}
        aria-activedescendant={aberto ? `${id}-${ABAS[destaque]!.id}` : undefined}
        aria-label="Seção das configurações"
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={aoTeclar}
        className={cn(
          'flex min-h-14 w-full items-center gap-3 rounded-lg border-2 bg-card px-3 py-2 text-left shadow-sm transition-colors',
          atual.borda,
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
          aria-label="Seções"
          className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-50 max-h-[min(26rem,60dvh)] overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-2xl"
        >
          {ABAS.map((a, i) => {
            const Icone = a.icone;
            const selecionada = a.id === valor;
            return (
              <li
                key={a.id}
                id={`${id}-${a.id}`}
                role="option"
                aria-selected={selecionada}
                onClick={() => escolher(i)}
                onPointerEnter={() => setDestaque(i)}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-3 rounded-md border-l-4 px-2.5 py-2 transition-colors',
                  a.borda,
                  selecionada ? a.bg : i === destaque ? 'bg-hover' : 'bg-transparent',
                )}
              >
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-md', a.bg, a.cor)}>
                  <Icone size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-[0.75rem] font-bold', selecionada ? a.cor : 'text-text')}>{a.label}</span>
                  <span className="block truncate text-[0.625rem] text-text-ter">{a.descricao}</span>
                </span>
                {selecionada && <Check size={15} className={cn('shrink-0', a.cor)} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
