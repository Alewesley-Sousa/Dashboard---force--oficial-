import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  aberto: boolean;
  titulo: string;
  descricao: string;
  variante?: 'danger' | 'default';
  textoConfirmar?: string;
  textoCancelar?: string;
  onConfirmar: () => void;
  onCancelar: () => void;
  carregando?: boolean;
};

export function ConfirmDialog({
  aberto,
  titulo,
  descricao,
  variante = 'default',
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  onConfirmar,
  onCancelar,
  carregando = false,
}: Props) {
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !carregando) onCancelar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, carregando, onCancelar]);

  if (!aberto) return null;

  const ehDanger = variante === 'danger';

  return (
    <div
      className="fixed inset-0 z-[310] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !carregando) onCancelar();
      }}
    >
      <div className="flex w-full max-w-md flex-col rounded-xl border border-border bg-card shadow-2xl">
        <div className="flex items-start justify-between border-b border-border px-5 py-4">
          <div className="flex items-start gap-3">
            {ehDanger && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-d/15 text-d">
                <AlertTriangle size={18} />
              </div>
            )}
            <div>
              <h3 className="text-base font-bold text-text">{titulo}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text disabled:opacity-50"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className="text-[0.8125rem] leading-relaxed text-text-sec">{descricao}</p>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="rounded border border-border bg-card px-3 py-2 text-[0.75rem] font-semibold text-text-sec transition hover:bg-hover hover:text-text disabled:opacity-50"
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={carregando}
            className={cn(
              'rounded px-4 py-2 text-[0.75rem] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60',
              ehDanger
                ? 'bg-d hover:bg-d/90'
                : 'bg-accent hover:bg-accent-hover',
            )}
          >
            {carregando ? 'Processando...' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}