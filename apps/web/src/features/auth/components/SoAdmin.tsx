import type { ReactNode } from 'react';
import { useEhAdmin } from '../hooks/useAuth';

/** Protege a tela no front (a API já barra de qualquer forma com 403). */
export function SoAdmin({ children }: { children: ReactNode }) {
  if (!useEhAdmin()) {
    return <p className="p-6 text-sm text-text-sec">Esta área é só para administradores.</p>;
  }
  return <>{children}</>;
}
