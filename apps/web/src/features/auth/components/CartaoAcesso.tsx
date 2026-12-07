import type { ReactNode } from 'react';
import logoForce from '@/assets/logo-force.png';

/** Moldura das telas de entrada: painel da marca (só em tela grande) + cartão do formulário. */
export function CartaoAcesso({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-app lg:grid-cols-[1fr_30rem]">
      <aside className="relative hidden overflow-hidden bg-accent lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-[28rem] w-[28rem] rounded-full bg-black/10" />
        <img src={logoForce} alt="Force" className="relative h-10 w-auto self-start brightness-0 invert" />
        <div className="relative max-w-md text-white">
          <h2 className="text-3xl font-semibold leading-tight">Controle da frota em um só lugar.</h2>
          <p className="mt-3 text-white/80">Ativos, pneus, eventos e alertas, com histórico de quem fez cada alteração.</p>
        </div>
        <p className="relative text-xs text-white/60">Force Dashboard</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        <div className="w-full max-w-sm">
          <img src={logoForce} alt="Force" className="mb-8 h-9 w-auto lg:hidden" />
          <h1 className="text-2xl font-semibold text-text">{titulo}</h1>
          <p className="mt-1.5 mb-7 text-sm text-text-sec">{subtitulo}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

// Altura 44px+ e fonte 16px no mobile evitam o zoom automático do iOS ao focar o campo.
export const CLASSE_CAMPO =
  'w-full rounded-lg border border-border bg-card px-3 py-2.5 text-base text-text outline-none transition placeholder:text-text-sec/60 focus:border-accent focus:ring-2 focus:ring-accent/20 sm:text-sm';
export const CLASSE_BOTAO =
  'w-full rounded-lg bg-accent px-3 py-3 text-sm font-medium text-white transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50';
