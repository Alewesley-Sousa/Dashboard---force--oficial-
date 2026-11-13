import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

type Props = {
  aberto: boolean;
  onFechar: () => void;
  children: ReactNode;
  /** Se true, clicar no backdrop fecha o modal. Default true. */
  fecharNoBackdrop?: boolean;
  /** Duração da animação de saída (ms). Default 250. */
  duracaoSaida?: number;
  /** z-index do overlay. Default 310. */
  zIndex?: number;
  /** Largura máxima do painel. Default 'max-w-3xl'. */
  maxWidth?: string;
  /** Classes adicionais no painel. */
  className?: string;
  /** Desabilita fechamento (durante salvamento, etc). */
  bloqueado?: boolean;
};

/**
 * Modal com animação de entrada e saída.
 *
 * - Backdrop: fade in (300ms) / fade out (250ms)
 * - Painel: fade + scale + translate (400ms entrada, 250ms saída)
 * - Desmonta do DOM só após a animação de saída terminar
 */
export function AnimatedModal({
  aberto,
  onFechar,
  children,
  fecharNoBackdrop = true,
  duracaoSaida = 250,
  zIndex = 310,
  maxWidth = 'max-w-3xl',
  className,
  bloqueado = false,
}: Props) {
  const [montado, setMontado] = useState(aberto);
  const [saindo, setSaindo] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (aberto) {
      setMontado(true);
      setSaindo(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    } else if (montado) {
      setSaindo(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        setMontado(false);
        setSaindo(false);
      }, duracaoSaida);
    }
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, duracaoSaida]);

  // ESC fecha
  useEffect(() => {
    if (!aberto || bloqueado) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, bloqueado, onFechar]);

  // Trava scroll do body
  useEffect(() => {
    if (!montado) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, [montado]);

  if (!montado) return null;

  const animandoSaida = saindo && !aberto;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 flex items-end justify-center p-0 sm:items-center sm:p-4',
        'transition-all duration-[300ms] ease-out',
        animandoSaida
          ? 'opacity-0 backdrop-blur-0 pointer-events-none'
          : 'opacity-100 backdrop-blur-sm',
      )}
      style={{
        zIndex,
        backgroundColor: animandoSaida ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.5)',
        transition: `background-color 300ms ease-out, opacity 300ms ease-out`,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && fecharNoBackdrop && !bloqueado) {
          onFechar();
        }
      }}
    >
      <div
        className={cn(
          'flex w-full flex-col rounded-t-xl rounded-b-none border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-xl sm:pb-0',
          maxWidth,
          className,
        )}
        style={{
          animation: animandoSaida
            ? `force-modal-out ${duracaoSaida}ms cubic-bezier(0.4, 0, 0.6, 1) forwards`
            : 'force-modal-in 400ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          maxHeight: '90dvh',
        }}
      >
        {children}
      </div>

      <style>{`
        @keyframes force-modal-in {
          0% {
            opacity: 0;
            transform: scale(0.94) translateY(12px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes force-modal-out {
          0% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
          100% {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
        }
      `}</style>
    </div>,
    document.body,
  );
}