import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * Animação FLIP (First, Last, Invert, Play) ao trocar o layout (grade ↔ lista).
 *
 * Uso: chame `capturar()` **antes** de mudar o estado que muda o layout; no
 * commit seguinte, os elementos com `data-flip-id` deslizam das posições
 * guardadas até as novas.
 *
 * (A versão anterior guardava as posições em todo render, então no momento
 * da troca já estava lendo as posições *novas* e a animação não acontecia.)
 */
export function useFlip(container: RefObject<HTMLElement | null>, gatilho: unknown) {
  const antes = useRef<Map<string, DOMRect> | null>(null);

  const capturar = useCallback(() => {
    const el = container.current;
    if (!el) return;
    const mapa = new Map<string, DOMRect>();
    el.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((n) => {
      mapa.set(n.dataset.flipId!, n.getBoundingClientRect());
    });
    antes.current = mapa;
  }, [container]);

  useLayoutEffect(() => {
    const el = container.current;
    const guardadas = antes.current;
    antes.current = null;
    if (!el || !guardadas) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    el.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((n) => {
      const prev = guardadas.get(n.dataset.flipId!);
      if (!prev) return;
      const next = n.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const sx = next.width ? prev.width / next.width : 1;
      const sy = next.height ? prev.height / next.height : 1;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;

      n.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, transformOrigin: 'top left', opacity: 0.85 },
          { transform: 'translate(0, 0) scale(1, 1)', transformOrigin: 'top left', opacity: 1 },
        ],
        { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    });
  }, [gatilho, container]);

  return capturar;
}
