import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { cn } from '@/lib/utils';

/** Selo colorido da classe de criticidade (A/B/C/D/ND). */
export function ClassePill({ classe }: { classe: Classe }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold"
      style={{
        backgroundColor: `${cor}73`,
        color: textoEscuro ? '#0A0C12' : '#FFFFFF',
      }}
    >
      {LABELS_CLASSE[classe]}
    </span>
  );
}

/** Selo Disponível / Indisponível. */
export function StatusPill({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[0.625rem] font-bold',
        disponivel ? 'bg-a/20 text-[#2FA861]' : 'bg-d/20 text-[#D45555]',
      )}
    >
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}
