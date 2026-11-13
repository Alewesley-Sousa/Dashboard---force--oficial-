import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

/* ============================================================
   9) CONTROLES DE ZOOM
   ============================================================ */

export function ControlesZoom({
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-sm">
      <button type="button" onClick={onZoomOut} className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Diminuir zoom" aria-label="Diminuir zoom">
        <ZoomOut size={14} />
      </button>
      <span className="min-w-[42px] text-center text-[0.625rem] font-bold text-text">{Math.round(zoom * 100)}%</span>
      <button type="button" onClick={onZoomIn} className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Aumentar zoom" aria-label="Aumentar zoom">
        <ZoomIn size={14} />
      </button>
      <button type="button" onClick={onReset} className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text" title="Resetar zoom" aria-label="Resetar zoom">
        <RotateCcw size={14} />
      </button>
    </div>
  );
}
