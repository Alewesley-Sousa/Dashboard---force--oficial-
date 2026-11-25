import { FileText, ClipboardList, AlertTriangle, CheckCircle2, XCircle, Activity, Wrench, MapPin, Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function IconeTipoEvento({ tipo, size = 20 }: { tipo: string; size?: number }) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return <AlertTriangle size={size} />;
  if (t.includes('vistoria')) return <ClipboardList size={size} />;
  if (t.includes('manuten')) return <Wrench size={size} />;
  if (t.includes('moviment')) return <MapPin size={size} />;
  return <FileText size={size} />;
}

export function BadgeStatus({ status }: { status: string | null }) {
  if (!status) return null;
  const s = status.toLowerCase();
  const paleta = s.includes('aberto')
    ? { bg: 'bg-c/15', text: 'text-[#8F6D2E]', ring: 'ring-c/30', icone: AlertTriangle }
    : s.includes('andamento')
      ? { bg: 'bg-accent/15', text: 'text-accent', ring: 'ring-accent/30', icone: Activity }
      : s.includes('resolv')
        ? { bg: 'bg-a/15', text: 'text-[#376F51]', ring: 'ring-a/30', icone: CheckCircle2 }
        : s.includes('cancel')
          ? { bg: 'bg-border', text: 'text-text-sec', ring: 'ring-border', icone: XCircle }
          : { bg: 'bg-border', text: 'text-text-sec', ring: 'ring-border', icone: Circle };

  const Icone = paleta.icone;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold ring-1',
        paleta.bg,
        paleta.text,
        paleta.ring,
      )}
    >
      <Icone size={11} />
      {status}
    </span>
  );
}

/* ============================================================
   COMPONENTE: TIMELINE DE STATUS

export function TimelineStatus({ status }: { status: string | null }) {
  const etapas = ['Aberto', 'Em andamento', 'Resolvido'];
  const s = (status ?? '').toLowerCase();
  const indiceAtual = s.includes('cancel') ? -1 : s.includes('resolv') ? 2 : s.includes('andamento') ? 1 : 0;

  if (s.includes('cancel')) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-d/20 bg-d/5 px-3 py-2">
        <XCircle size={14} className="text-d" />
        <span className="text-[0.6875rem] font-medium text-d">Evento cancelado</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {etapas.map((etapa, i) => {
        const ativo = i <= indiceAtual;
        const atual = i === indiceAtual;
        return (
          <div key={etapa} className="flex flex-1 items-center gap-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full transition-all',
                  ativo
                    ? 'bg-accent text-white'
                    : 'bg-subcard text-text-ter ring-1 ring-border',
                  atual && 'scale-110 ring-4 ring-accent/20',
                )}
              >
                {ativo ? (
                  <Check size={11} strokeWidth={3} />
                ) : (
                  <span className="text-[0.625rem] font-bold">{i + 1}</span>
                )}
              </div>
              <span
                className={cn(
                  'whitespace-nowrap text-[0.5625rem] font-medium',
                  atual ? 'text-accent' : 'text-text-ter',
                )}
              >
                {etapa}
              </span>
            </div>
            {i < etapas.length - 1 && (
              <div
                className={cn(
                  'h-0.5 flex-1 rounded-full',
                  i < indiceAtual ? 'bg-accent' : 'bg-border',
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENTE: BLOCO DE INFORMAÇÃO

export function BlocoInfo({
  icone: Icone,
  label,
  children,
  destaque,
}: {
  icone: typeof FileText;
  label: string;
  children: React.ReactNode;
  destaque?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-card p-3',
        destaque ? 'border-accent/25 bg-accent/[0.03]' : 'border-border-sub',
      )}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icone size={11} className={destaque ? 'text-accent' : 'text-text-ter'} />
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
