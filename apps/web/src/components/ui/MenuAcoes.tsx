import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AcaoMenu = {
  rotulo: string;
  icone: ReactNode;
  onSelecionar: () => void;
  /** Destaca em vermelho (ex.: excluir). */
  perigo?: boolean;
};

type Props = {
  /** Título da folha (ex.: o código do item). */
  titulo: string;
  acoes: AcaoMenu[];
  className?: string;
};

/**
 * Menu de ações para o toque: botão "⋮" de 44×44px que abre uma folha inferior
 * (bottom sheet) com as ações em linhas de 48px. Renderiza em portal, então não é
 * cortado por `overflow-hidden` dos pais. Fecha com Esc, toque fora ou ao escolher.
 */
export function MenuAcoes({ titulo, acoes, className }: Props) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const primeiro = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    primeiro.current?.focus();
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('keydown', onKey);
      gatilho.current?.focus();
    };
  }, [aberto]);

  return (
    <>
      <button
        ref={gatilho}
        type="button"
        onClick={() => setAberto(true)}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? id : undefined}
        aria-label={`Ações de ${titulo}`}
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-sec transition active:bg-hover hover:text-text',
          className,
        )}
      >
        <MoreVertical size={18} />
      </button>

      {aberto &&
        createPortal(
          <div
            className="fixed inset-0 z-[320] flex items-end bg-black/50 backdrop-blur-[1px]"
            onClick={() => setAberto(false)}
          >
            <div
              id={id}
              role="menu"
              aria-label={`Ações de ${titulo}`}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-2xl border border-b-0 border-border bg-card pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-2xl"
              style={{ animation: 'folha-acoes-in 220ms ease-out' }}
            >
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
              <div className="truncate px-4 pb-1 pt-3 text-[0.6875rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                {titulo}
              </div>
              <div className="flex flex-col px-2 pb-1">
                {acoes.map((a, i) => (
                  <button
                    key={a.rotulo}
                    ref={i === 0 ? primeiro : undefined}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAberto(false);
                      a.onSelecionar();
                    }}
                    className={cn(
                      'flex min-h-12 items-center gap-3 rounded-lg px-3 text-left text-[0.875rem] font-medium transition active:bg-hover',
                      a.perigo ? 'text-d' : 'text-text',
                    )}
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center">{a.icone}</span>
                    {a.rotulo}
                  </button>
                ))}
              </div>
              <div className="px-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="flex min-h-12 w-full items-center justify-center rounded-lg border border-border text-[0.8125rem] font-semibold text-text-sec transition active:bg-hover"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
