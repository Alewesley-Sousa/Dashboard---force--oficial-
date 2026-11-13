import { useEffect, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { FRASE_CONFIRMACAO, fraseConfere } from '@force/shared';
import { cn } from '@/lib/utils';

type Props = {
  aberto: boolean;
  titulo: string;
  subtitulo?: string;
  /** Lista do que vai mudar (ex.: "Dias na lixeira: 30 → 45"). */
  mudancas: string[];
  carregando?: boolean;
  onConfirmar: (frase: string) => void;
  onCancelar: () => void;
};

/** Confirmação em duas etapas: o usuário precisa digitar a frase para liberar o botão. */
export function ConfirmacaoFrase({ aberto, titulo, subtitulo = 'Confira o que vai mudar antes de confirmar.', mudancas, carregando = false, onConfirmar, onCancelar }: Props) {
  const [texto, setTexto] = useState('');

  useEffect(() => {
    if (aberto) setTexto('');
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !carregando) onCancelar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, carregando, onCancelar]);

  if (!aberto) return null;
  const confere = fraseConfere(texto);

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
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-c/15 text-[#8F6D2E]">
              <ShieldAlert size={18} />
            </div>
            <div>
              <h2 className="text-[0.875rem] font-bold text-text">{titulo}</h2>
              <p className="mt-0.5 text-[0.6875rem] text-text-sec">{subtitulo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text disabled:opacity-50"
            aria-label="Fechar"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-3 px-5 py-4">
          <ul className="flex flex-col gap-1 rounded-lg border border-border-sub bg-subcard px-3 py-2">
            {mudancas.map((m) => (
              <li key={m} className="text-[0.6875rem] text-text">{m}</li>
            ))}
          </ul>

          <label className="flex flex-col gap-1.5 text-[0.6875rem] text-text-sec">
            <span>
              Para confirmar, digite: <strong className="select-all text-text">{FRASE_CONFIRMACAO}</strong>
            </span>
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && confere && !carregando) onConfirmar(texto);
              }}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              className={cn(
                'rounded border bg-card px-2.5 py-1.5 text-[0.75rem] text-text outline-none',
                confere ? 'border-a' : 'border-border focus:border-accent',
              )}
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="rounded-md border border-border px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirmar(texto)}
            disabled={!confere || carregando}
            className="rounded-md bg-accent px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            {carregando ? 'Salvando…' : 'Confirmar e salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
