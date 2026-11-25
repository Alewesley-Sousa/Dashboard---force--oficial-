import { useState } from 'react';
import { Search, Copy, Check, Package } from 'lucide-react';
import { toast } from 'sonner';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';
import { type SubAtivo, iconePorTipo } from './lib';

export function BadgeClasse({ classe }: { classe: Classe }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
      style={{
        backgroundColor: `${cor}20`,
        color: textoEscuro ? '#376F51' : cor,
        border: `1px solid ${cor}50`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cor }} />
      {LABELS_CLASSE[classe]}
    </span>
  );
}

export function PillDisponibilidade({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
        disponivel
          ? 'bg-a/12 text-[#4A9E72] ring-1 ring-a/25'
          : 'bg-d/12 text-[#B85450] ring-1 ring-d/25',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', disponivel ? 'bg-[#4A9E72]' : 'bg-[#B85450]')} />
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}

export function StatCard({
  label,
  valor,
  cor,
  icone: Icone,
}: {
  label: string;
  valor: number;
  cor: 'neutro' | 'bom' | 'ruim' | 'alerta';
  icone: typeof Package;
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#4A9E72]', icone: 'text-[#4A9E72]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#B89040]', icone: 'text-[#B89040]' },
  }[cor];

  return (
    <div className={cn('flex items-center gap-2 rounded-lg border p-2.5', paleta.bg, paleta.border)}>
      <Icone size={16} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-base font-bold leading-none', paleta.text)}>{valor}</span>
        <span className="truncate text-[0.5625rem] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

export function CodigoCopiado({ codigo, children }: { codigo: string; children: React.ReactNode }) {
  const [copiado, setCopiado] = useState(false);
  function copiar() {
    navigator.clipboard.writeText(codigo);
    setCopiado(true);
    toast.success(`Código ${codigo} copiado`);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={copiar}
      title={`Copiar ${codigo}`}
      className="group flex items-center gap-1 text-left transition hover:text-accent"
    >
      {children}
      <span className={cn('opacity-0 transition-opacity group-hover:opacity-100', copiado && 'opacity-100')}>
        {copiado ? <Check size={10} className="text-a" /> : <Copy size={10} />}
      </span>
    </button>
  );
}

export function LinhaSubAtivo({ sub }: { sub: SubAtivo }) {
  const Icone = iconePorTipo(sub.tipo);
  return (
    <tr className="group border-b border-border-sub transition-colors last:border-b-0 hover:bg-accent/5">
      <td className="px-3 py-2.5">
        <CodigoCopiado codigo={sub.codigo}>
          <span className="font-mono text-[0.6875rem] font-bold text-text">{sub.codigo}</span>
        </CodigoCopiado>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <Icone size={12} className="shrink-0 text-text-ter" />
          <span className="truncate text-[0.71875rem] text-text">{sub.tipo ?? '—'}</span>
        </div>
      </td>
      <td className="max-w-[180px] px-3 py-2.5 text-[0.6875rem] text-text-sec">
        <div className="truncate">
          {sub.marca ?? '—'}
          {sub.modelo && (<><span className="mx-0.5 text-text-ter">/</span>{sub.modelo}</>)}
        </div>
      </td>
      <td className="px-3 py-2.5"><BadgeClasse classe={sub.classe} /></td>
      <td className="px-3 py-2.5"><PillDisponibilidade disponivel={sub.disponivel} /></td>
    </tr>
  );
}

export function CardSubAtivo({ sub }: { sub: SubAtivo }) {
  const Icone = iconePorTipo(sub.tipo);
  return (
    <div className={cn('flex flex-col gap-2 rounded-lg border-2 border-border bg-card p-3', 'transition-all duration-150 hover:-translate-y-0.5 hover:border-accent hover:shadow-md')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-subcard">
            <Icone size={16} className="text-text-sec" />
          </div>
          <CodigoCopiado codigo={sub.codigo}>
            <span className="font-mono text-[0.75rem] font-bold text-text">{sub.codigo}</span>
          </CodigoCopiado>
        </div>
        <BadgeClasse classe={sub.classe} />
      </div>
      <div className="flex flex-col gap-0.5">
        <span className="truncate text-[0.75rem] font-medium text-text">{sub.tipo ?? 'Sem tipo'}</span>
        <span className="truncate text-[0.65625rem] text-text-sec">
          {sub.marca ?? '—'}{sub.modelo && ` / ${sub.modelo}`}
        </span>
      </div>
      <div className="flex items-center justify-between border-t border-border-sub pt-2">
        <PillDisponibilidade disponivel={sub.disponivel} />
        {sub.status && <span className="truncate text-[0.59375rem] text-text-ter">{sub.status}</span>}
      </div>
    </div>
  );
}

export function EmptyState({ temFiltro, onLimpar }: { temFiltro: boolean; onLimpar: () => void }) {
  if (temFiltro) {
    return (
      <div className="flex flex-col items-center gap-3 p-10 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subcard">
          <Search size={22} className="text-text-ter" />
        </div>
        <div>
          <p className="text-sm font-medium text-text">Nenhum resultado</p>
          <p className="mt-0.5 text-[0.71875rem] text-text-ter">Nenhum sub-ativo bate com os filtros aplicados</p>
        </div>
        <button type="button" onClick={onLimpar} className="mt-1 rounded border border-border px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover">
          Limpar filtros
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subcard">
        <Package size={22} className="text-text-ter" />
      </div>
      <div>
        <p className="text-sm font-medium text-text">Nenhum sub-ativo</p>
        <p className="mt-0.5 text-[0.71875rem] text-text-ter">Este ativo ainda não tem sub-ativos cadastrados</p>
      </div>
    </div>
  );
}

export function SkeletonLinha() {
  return (
    <tr className="border-b border-border-sub">
      {Array.from({ length: 5 }).map((_, i) => (
        <td key={i} className="px-3 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-hover" />
        </td>
      ))}
    </tr>
  );
}
