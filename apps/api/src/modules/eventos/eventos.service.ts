import { eq, and } from 'drizzle-orm';
import { db } from '@force/db/client';
import { eventos, ativos, subAtivos } from '@force/db/schema';

export function listar(q: { ativo?: string; sub_ativo?: string }) {
  const conditions = [];
  if (q.ativo) {
    const a = db.select({ id: ativos.id }).from(ativos).where(eq(ativos.codigo, q.ativo)).get();
    if (!a) return { items: [], total: 0 };
    conditions.push(eq(eventos.ativo_id, a.id));
  }
  if (q.sub_ativo) {
    const s = db.select({ id: subAtivos.id }).from(subAtivos).where(eq(subAtivos.codigo, q.sub_ativo)).get();
    if (!s) return { items: [], total: 0 };
    conditions.push(eq(eventos.sub_ativo_id, s.id));
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const items = db.select().from(eventos).where(where).all();
  return { items, total: items.length };
}