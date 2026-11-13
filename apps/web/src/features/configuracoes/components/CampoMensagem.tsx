import { forwardRef, useMemo, useRef, type ChangeEvent } from 'react';
import { cn } from '@/lib/utils';
import { partirMensagem } from './alerta-estado';

const TEXTO =
  'w-full whitespace-pre-wrap break-words rounded border px-2 py-1.5 text-[0.75rem] leading-[1.4] font-[inherit]';

type Props = {
  valor: string;
  validas: Set<string>;
  maxLength: number;
  placeholder?: string;
  onChange: (valor: string) => void;
};

/** Textarea que pinta `{variavel}` de azul quando existe e de vermelho quando não existe. */
export const CampoMensagem = forwardRef<HTMLTextAreaElement, Props>(function CampoMensagem(
  { valor, validas, maxLength, placeholder, onChange },
  ref,
) {
  const fundo = useRef<HTMLDivElement>(null);
  const trechos = useMemo(() => partirMensagem(valor, validas), [valor, validas]);

  return (
    <div className="relative">
      <div
        ref={fundo}
        aria-hidden
        className={cn(TEXTO, 'pointer-events-none absolute inset-0 overflow-hidden border-transparent bg-card text-text')}
      >
        {trechos.map((t, i) => (
          <span
            key={i}
            className={cn(
              t.tipo === 'valida' && 'font-semibold text-[#2563EB]',
              t.tipo === 'invalida' && 'font-semibold text-d',
            )}
          >
            {t.texto}
          </span>
        ))}
        {/* mantém a última linha vazia com a mesma altura do textarea */}
        {'​'}
      </div>
      <textarea
        ref={ref}
        value={valor}
        rows={2}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(ev: ChangeEvent<HTMLTextAreaElement>) => onChange(ev.target.value)}
        onScroll={(ev) => {
          if (fundo.current) fundo.current.scrollTop = ev.currentTarget.scrollTop;
        }}
        className={cn(
          TEXTO,
          'relative block resize-none border-border bg-transparent text-transparent caret-accent outline-none focus:border-accent',
          'placeholder:text-text-ter',
        )}
      />
    </div>
  );
});
