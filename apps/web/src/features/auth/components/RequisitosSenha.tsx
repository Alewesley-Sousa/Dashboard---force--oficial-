import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { REQUISITOS_SENHA } from '../lib/senha';

/** Lista que vai ficando verde conforme a senha digitada cumpre cada regra. */
export function RequisitosSenha({ senha }: { senha: string }) {
  return (
    <ul className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2" aria-label="Requisitos da senha">
      {REQUISITOS_SENHA.map((r) => {
        const ok = r.ok(senha);
        return (
          <li key={r.id} className={cn('flex items-center gap-1.5', ok ? 'text-green-600' : 'text-text-sec')}>
            {ok ? <Check size={13} /> : <Circle size={13} />}
            {r.texto}
          </li>
        );
      })}
    </ul>
  );
}
