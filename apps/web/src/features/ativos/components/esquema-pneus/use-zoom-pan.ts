import { useEffect, useRef, useState } from 'react';

/* ============================================================
   10) HOOK useZoomPan
   ============================================================ */

export function useZoomPan(aberto: boolean) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const refInicio = useRef<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (aberto) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [aberto]);

  const zoomIn = () => setZoom((z) => Math.min(3, z + 0.15));
  const zoomOut = () => setZoom((z) => Math.max(0.4, z - 0.15));
  const reset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !aberto) return;

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (e.deltaY < 0) zoomIn();
      else zoomOut();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [aberto]);

  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setArrastando(true);
    refInicio.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!arrastando || !refInicio.current) return;
    setPan({
      x: e.clientX - refInicio.current.x,
      y: e.clientY - refInicio.current.y,
    });
  };

  const onMouseUp = () => {
    setArrastando(false);
    refInicio.current = null;
  };

  return {
    zoom,
    pan,
    arrastando,
    containerRef,
    zoomIn,
    zoomOut,
    reset,
    onMouseDown,
    onMouseMove,
    onMouseUp,
  };
}
