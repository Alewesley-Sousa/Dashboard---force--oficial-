import type { ReactNode } from 'react';
import logoForce from '@/assets/logo-force.png';
import { CaminhaoFundo } from './CaminhaoFundo';

/** Moldura das telas de entrada: painel da marca (só em tela grande) + cartão do formulário. */
export function CartaoAcesso({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-app lg:grid-cols-[1fr_30rem]">
      <aside className="relative hidden overflow-hidden bg-accent lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-[28rem] w-[28rem] rounded-full bg-black/10" />
        <CaminhaoFundo className="pointer-events-none absolute bottom-6 left-1/2 w-[135%] max-w-none -translate-x-1/2 text-white opacity-30" />
        <img src={logoForce} alt="Force" className="relative h-10 w-auto self-start brightness-0 invert" />
        <div className="relative max-w-md text-white">
          <h2 className="text-3xl font-semibold leading-tight">Controle da frota em um só lugar.</h2>
          <p className="mt-3 text-white/80">Ativos, pneus, eventos e alertas, com histórico de quem fez cada alteração.</p>
        </div>
        <p className="relative text-xs text-white/60">Force Dashboard</p>
      </aside>

      <main className="relative flex items-center justify-center overflow-hidden px-5 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        {/* Celular: caminhão discreto ao fundo; o formulário fica num cartão opaco para a leitura não sofrer */}
        <CaminhaoFundo className="pointer-events-none absolute inset-x-0 bottom-4 w-[190%] max-w-none -translate-x-[22%] text-accent opacity-[0.09] lg:hidden" />
        <div className="relative w-full max-w-sm rounded-2xl border border-border bg-card/95 p-6 shadow-sm backdrop-blur-sm lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
          <img src={logoForce} alt="Force" className="mb-6 h-9 w-auto lg:hidden" />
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
