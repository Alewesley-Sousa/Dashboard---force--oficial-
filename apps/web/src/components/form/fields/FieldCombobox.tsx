import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  opcoes: string[];
  erro?: string;
  placeholder?: string;
  obrigatorio?: boolean;
  disabled?: boolean;
  helpText?: string;
  className?: string;
  /** Texto do botão "criar novo". Ex: "Criar tipo" vira "Criar tipo 'X'". */
  labelCriar?: string;
  /**
   * Se `true` (default), mostra o botão "+ Criar 'X'" quando o usuário
   * digita um valor que não está na lista.
   * Se `false`, o campo só aceita valores existentes (útil para "ativo pai").
   */
  permitirCriar?: boolean;
};

export function FieldCombobox({
  label,
  value,
  onChange,
  opcoes,
  erro,
  placeholder = 'Selecione ou digite...',
  obrigatorio,
  disabled,
  helpText,
  className,
  labelCriar = 'Adicionar',
  permitirCriar = true,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fecha ao clicar fora — e comita apenas se permitirCriar
  useEffect(() => {
    const onClickFora = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        if (aberto) {
          if (permitirCriar) {
            if (busca.trim() && busca !== value) {
              onChange(busca.trim());
            }
          } else {
            // Só aceita o que existe: se o texto atual não é uma opção válida,
            // volta para o último value confirmado.
            const termo = busca.trim();
            const match = opcoes.find(
              (o) => o.toLowerCase() === termo.toLowerCase(),
            );
            if (match) {
              onChange(match);
            }
            // se não for match, não faz nada (o input volta a mostrar `value`)
          }
          setAberto(false);
        }
      }
    };
    document.addEventListener('mousedown', onClickFora);
    return () => document.removeEventListener('mousedown', onClickFora);
  }, [aberto, busca, value, onChange, opcoes, permitirCriar]);

  function abrir() {
    if (disabled) return;
    setBusca(value);
    setAberto(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function selecionar(v: string) {
    onChange(v);
    setBusca(v);
    setAberto(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault();
      setBusca(value);
      setAberto(false);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const termo = busca.trim();
      if (!termo) return;

      const match = opcoes.find(
        (o) => o.toLowerCase() === termo.toLowerCase(),
      );

      if (match) {
        selecionar(match);
        return;
      }

      // Não achou. Se permitir criar, cria. Se não, mantém aberto
      // com a lista (o usuário vê as opções e escolhe uma).
      if (permitirCriar) {
        selecionar(termo);
      }
    }
  }

  const filtradas = busca
    ? opcoes.filter((o) => o.toLowerCase().includes(busca.toLowerCase()))
    : opcoes;

  const termoNovo =
    permitirCriar &&
    busca.trim() &&
    !opcoes.some((o) => o.toLowerCase() === busca.trim().toLowerCase())
      ? busca.trim()
      : null;

  const valorExibido = aberto ? busca : value;

  return (
    <div ref={wrapperRef} className={cn('flex flex-col gap-1', className)}>
      <label className="flex items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
        {label}
        {obrigatorio && <span className="text-d">*</span>}
      </label>

      <div className="relative">
        <div
          className={cn(
            'flex items-center rounded border bg-card transition-colors',
            'focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20',
            erro ? 'border-d' : 'border-border',
            disabled && 'cursor-not-allowed bg-subcard opacity-60',
          )}
          onClick={abrir}
        >
          <input
            ref={inputRef}
            type="text"
            value={valorExibido}
            onChange={(e) => {
              setBusca(e.target.value);
              if (!aberto) setAberto(true);
            }}
            onFocus={() => {
              if (!aberto) setBusca(value);
              setAberto(true);
            }}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              'w-full min-w-0 bg-transparent px-3 py-2 text-sm text-text outline-none placeholder:text-text-ter',
              disabled && 'cursor-not-allowed',
            )}
          />
          <ChevronDown
            size={14}
            className={cn(
              'mr-2.5 shrink-0 text-text-ter transition-transform',
              aberto && 'rotate-180',
            )}
          />
        </div>

        {aberto && !disabled && (
          <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-[240px] overflow-y-auto rounded border border-border bg-card p-1 shadow-lg">
            {termoNovo && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selecionar(termoNovo)}
                className="flex w-full items-center gap-2 rounded-sm bg-accent-soft px-2.5 py-1.5 text-left text-xs font-medium text-accent transition hover:bg-accent hover:text-white"
              >
                <Plus size={12} className="shrink-0" />
                {labelCriar} “{termoNovo}”
              </button>
            )}

            {filtradas.length === 0 && !termoNovo && (
              <div className="px-3 py-2 text-xs text-text-ter">
                {permitirCriar
                  ? 'Nenhuma opção. Digite para adicionar.'
                  : 'Nenhum resultado. Escolha um dos valores disponíveis.'}
              </div>
            )}

            {filtradas.map((o) => (
              <button
                key={o}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selecionar(o)}
                className={cn(
                  'flex w-full items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-left text-xs transition',
                  o === value
                    ? 'bg-accent font-semibold text-white'
                    : 'text-text hover:bg-hover',
                )}
              >
                <span className="truncate">{o}</span>
                {o === value && <Check size={12} className="shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {erro && <span className="text-[0.6875rem] font-medium text-d">{erro}</span>}
      {!erro && helpText && <span className="text-[0.6875rem] text-text-ter">{helpText}</span>}
    </div>
  );
}