import type { ReactNode } from 'react';

/** Moldura das telas de entrada (login e troca de senha obrigatória). */
export function CartaoAcesso({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-text">{titulo}</h1>
        <p className="mt-1 mb-5 text-sm text-text-sec">{subtitulo}</p>
        {children}
      </div>
    </div>
  );
}

export const CLASSE_CAMPO =
  'w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text outline-none transition focus:border-accent';
export const CLASSE_BOTAO =
  'w-full rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50';
