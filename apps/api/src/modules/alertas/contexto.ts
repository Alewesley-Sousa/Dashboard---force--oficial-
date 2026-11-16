/** Helpers e contexto compartilhados pelo motor de alertas (carregado uma vez e cruzado em memória). */
import { isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, contratos, eventos, pneus, subAtivos } from '@force/db/schema';
import {
  type ConfigRegras,
  type Entidade,
  type Registro,
} from '@force/shared';
import { criarRelogio, type Relogio } from '../../shared/relogio.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';

/** Texto vazio, "-" (placeholder dos imports) e null contam como ausente. */
export function limpo(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const t = String(v).trim();
  return t === '' || t === '-' ? null : t;
}

export function numero(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const t = String(v).trim().replace(',', '.');
  if (t === '' || t === '-') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function diasAte(r: Relogio, deISO: string | null, hoje: string): number | null {
  return deISO ? r.diasEntre(deISO, hoje) : null;
}

/** Registro de um item. `item` é a identificação estável (usada nas baixas). */
export type RegistroComRotulo = { item: string; rotulo: string; dados: Registro };

/* ---------- contexto: tudo carregado uma vez e cruzado em memória ---------- */

export type Contexto = {
  config: ConfigRegras;
  r: Relogio;
  hoje: string;
  memo: Map<Entidade, RegistroComRotulo[]>;
  ativos: (typeof ativos.$inferSelect)[];
  subs: (typeof subAtivos.$inferSelect)[];
  pneus: (typeof pneus.$inferSelect)[];
  eventos: (typeof eventos.$inferSelect)[];
  contratos: (typeof contratos.$inferSelect)[];
  ativoPorId: Map<number, typeof ativos.$inferSelect>;
};

export function criarContexto(config: ConfigRegras = obterConfig()): Contexto {
  const r = criarRelogio(config.fuso_horario);
  const todosAtivos = db.select().from(ativos).where(isNull(ativos.excluido_em)).all();
  return {
    config,
    r,
    hoje: r.hojeISO(),
    memo: new Map(),
    ativos: todosAtivos,
    subs: db.select().from(subAtivos).where(isNull(subAtivos.excluido_em)).all(),
    pneus: db.select().from(pneus).where(isNull(pneus.excluido_em)).all(),
    eventos: db.select().from(eventos).where(isNull(eventos.excluido_em)).all(),
    contratos: db.select().from(contratos).all(),
    ativoPorId: new Map(todosAtivos.map((a) => [a.id, a])),
  };
}
