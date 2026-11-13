import { CheckCircle2, XCircle } from 'lucide-react';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';

/* ============================================================
   BADGES
   ============================================================ */

export function BadgeClasse({ classe, size = 'md' }: { classe: Classe; size?: 'sm' | 'md' }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-bold',
        size === 'sm' ? 'px-2 py-0.5 text-[0.625rem]' : 'px-2.5 py-1 text-[0.6875rem]',
      )}
      style={{
        backgroundColor: `${cor}20`,
        color: textoEscuro ? '#376F51' : cor,
        border: `1px solid ${cor}50`,
      }}
    >
      <span
        className={size === 'sm' ? 'h-1.5 w-1.5 rounded-full' : 'h-2 w-2 rounded-full'}
        style={{ backgroundColor: cor }}
      />
      Classe {LABELS_CLASSE[classe]}
    </span>
  );
}

export function BadgeDisponibilidade({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold',
        disponivel
          ? 'bg-a/12 text-[#4A9E72] ring-1 ring-a/25'
          : 'bg-d/12 text-[#B85450] ring-1 ring-d/25',
      )}
    >
      {disponivel ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}
