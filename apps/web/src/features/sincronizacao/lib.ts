import type { EntidadeSync } from '@force/shared';
import { ApiError } from '@/lib/api/client';

export function msgErro(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Não foi possível concluir a ação';
}

export function dataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

/** "há 5 min", "há 2 h", "há 3 dias" — para o usuário bater o olho. */
export function haQuanto(iso: string | null | undefined): string {
  if (!iso) return 'nunca';
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms)) return '—';
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return 'agora há pouco';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return `há ${d} dia${d > 1 ? 's' : ''}`;
}

export function mostrarValor(v: unknown): string {
  if (v === null || v === undefined || v === '' || v === '-') return '(vazio)';
  return String(v);
}

const ROTA: Record<EntidadeSync, string> = { ativo: '/ativos', sub_ativo: '/sub-ativos', pneu: '/pneus', evento: '/eventos' };

/** Abre a lista da entidade já filtrada pelo código. */
export function hrefDe(entidade: EntidadeSync, codigo: string): string {
  return `${ROTA[entidade]}?busca=${encodeURIComponent(codigo)}`;
}

export const BOTAO =
  'inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[0.75rem] font-medium text-text transition hover:bg-accent/10 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50';
export const BOTAO_PRIMARIO =
  'inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-[0.75rem] font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
export const CARTAO = 'rounded-xl border border-border bg-card shadow-sm';
