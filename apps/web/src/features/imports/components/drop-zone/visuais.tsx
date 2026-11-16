import {
  FileSpreadsheet,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/* ============================================================
   SUBCOMPONENTE: CANTOS ANIMADOS (efeito "arrastando")
   ============================================================ */

export function CantosAnimados() {
  return (
    <>
      <span
        className="absolute left-2 top-2 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-accent"
        style={{ animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite' }}
      />
      <span
        className="absolute right-2 top-2 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.15s',
        }}
      />
      <span
        className="absolute bottom-2 left-2 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.3s',
        }}
      />
      <span
        className="absolute bottom-2 right-2 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.45s',
        }}
      />
    </>
  );
}

/* ============================================================
   SUBCOMPONENTE: ANEL DE PROGRESSO
   ============================================================ */

export function AnelProgresso({ valor }: { valor: number }) {
  const raio = 26;
  const circunferencia = 2 * Math.PI * raio;
  const offset = circunferencia - (valor / 100) * circunferencia;

  return (
    <div className="relative flex h-16 w-16 items-center justify-center">
      <svg
        width={64}
        height={64}
        viewBox="0 0 64 64"
        className="-rotate-90"
      >
        <circle
          cx={32}
          cy={32}
          r={raio}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={4}
        />
        <circle
          cx={32}
          cy={32}
          r={raio}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.3s ease' }}
        />
      </svg>
      <span className="absolute text-[0.6875rem] font-bold text-accent">
        {Math.round(valor)}%
      </span>
    </div>
  );
}

/* ============================================================
   SUBCOMPONENTE: CARD DE FORMATO SUPORTADO
   ============================================================ */

export function CardFormato({
  ext,
  label,
  cor,
  bgCor,
  icone: Icone,
}: {
  ext: string;
  label: string;
  cor: string;
  bgCor: string;
  icone: typeof FileSpreadsheet;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-border-sub bg-subcard px-2 py-1.5 transition hover:border-accent/30 hover:bg-accent/[0.02]">
      <div
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded',
          bgCor,
          cor,
        )}
      >
        <Icone size={12} />
      </div>
      <div className="flex flex-col">
        <span className="font-mono text-[0.625rem] font-bold uppercase text-text">
          .{ext}
        </span>
        <span className="text-[0.53125rem] text-text-ter">{label}</span>
      </div>
    </div>
  );
}
