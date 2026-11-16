import { useState } from 'react';
import { Truck, Copy, Check, ExternalLink, FileText, ClipboardList, AlertTriangle, MapPin, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { diasDesde, formatarData } from './helpers';

/* ============================================================
   STAT CARD — valor aceita unknown (null incluso)
   ============================================================ */

export function StatCard({
  icone: Icone,
  label,
  valor,
  cor = 'neutro',
  onClick,
}: {
  icone: typeof Truck;
  label: string;
  valor: unknown;
  cor?: 'neutro' | 'bom' | 'ruim' | 'alerta' | 'info';
  onClick?: () => void;
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#4A9E72]', icone: 'text-[#4A9E72]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#B89040]', icone: 'text-[#B89040]' },
    info: { bg: 'bg-accent/8', border: 'border-accent/30', text: 'text-accent', icone: 'text-accent' },
  }[cor];

  const valorExibido =
    valor === null || valor === undefined || valor === '' ? '—' : String(valor);

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex items-center gap-2.5 rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md',
          paleta.bg,
          paleta.border,
        )}
      >
        <Icone size={18} className={cn('shrink-0', paleta.icone)} />
        <div className="flex min-w-0 flex-col">
          <span className={cn('text-lg font-bold leading-none', paleta.text)}>
            {valorExibido}
          </span>
          <span className="truncate text-[0.59375rem] font-medium uppercase tracking-[0.05em] text-text-ter">
            {label}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-lg border p-3 text-left',
        paleta.bg,
        paleta.border,
      )}
    >
      <Icone size={18} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-lg font-bold leading-none', paleta.text)}>
          {valorExibido}
        </span>
        <span className="truncate text-[0.59375rem] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   LINHA INFO — valor aceita unknown (null incluso)
   ============================================================ */

export function LinhaInfo({
  icone: Icone,
  label,
  valor,
  copiavel,
  link,
}: {
  icone: typeof Truck;
  label: string;
  valor: unknown;
  copiavel?: boolean;
  link?: string;
}) {
  const [copiado, setCopiado] = useState(false);

  const valorStr =
    valor === null || valor === undefined || valor === ''
      ? '—'
      : String(valor);

  function copiar() {
    if (valor === null || valor === undefined || valor === '') return;
    navigator.clipboard.writeText(String(valor));
    setCopiado(true);
    toast.success(`${label} copiado`);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="flex items-start gap-2 border-b border-border-sub py-2 last:border-b-0">
      <Icone size={12} className="mt-0.5 shrink-0 text-text-ter" />
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[0.75rem] text-accent hover:underline"
            >
              {valorStr}
              <ExternalLink size={10} />
            </a>
          ) : (
            <span className="break-words text-[0.75rem] text-text">{valorStr}</span>
          )}
          {copiavel && valorStr !== '—' && (
            <button
              type="button"
              onClick={copiar}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-text-ter opacity-0 transition hover:bg-hover hover:text-text group-hover:opacity-100"
              title={`Copiar ${label.toLowerCase()}`}
            >
              {copiado ? <Check size={10} className="text-a" /> : <Copy size={10} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   BLOCO
   ============================================================ */

export function Bloco({
  titulo,
  icone: Icone,
  children,
  acao,
}: {
  titulo: string;
  icone: typeof Truck;
  children: React.ReactNode;
  acao?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border-sub bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          <Icone size={10} />
          {titulo}
        </h3>
        {acao}
      </div>
      {children}
    </div>
  );
}

/* ============================================================
   ITEM EVENTO
   ============================================================ */

/** Ícone do tipo de evento (renderiza direto, sem criar componente durante a renderização). */
export function IconeEvento({ tipo, size, className }: { tipo: string; size: number; className?: string }) {
  const t = tipo.toLowerCase();
  if (t.includes('avaria')) return <AlertTriangle size={size} className={className} />;
  if (t.includes('vistoria')) return <ClipboardList size={size} className={className} />;
  if (t.includes('manuten')) return <Activity size={size} className={className} />;
  if (t.includes('moviment')) return <MapPin size={size} className={className} />;
  return <FileText size={size} className={className} />;
}

export function ItemEvento({ evento }: { evento: { tipo: string; data_evento: string; descricao: string } }) {
  const dias = diasDesde(evento.data_evento);

  return (
    <div className="flex items-start gap-2 border-b border-border-sub py-2 last:border-b-0">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subcard">
        <IconeEvento tipo={evento.tipo} size={11} className="text-text-sec" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[0.6875rem] font-semibold text-text">{evento.tipo}</span>
          <span className="shrink-0 text-[0.5625rem] text-text-ter">
            {formatarData(evento.data_evento)}
            {dias !== null && dias > 0 && ` · ${dias}d`}
          </span>
        </div>
        <span className="line-clamp-2 text-[0.65625rem] text-text-sec">{evento.descricao}</span>
      </div>
    </div>
  );
}
