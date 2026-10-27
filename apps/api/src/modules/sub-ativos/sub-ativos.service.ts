import { and, eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { subAtivos, ativos } from '@force/db/schema';

export function listar(q: { ativo?: string; classe?: string }) {
  const conditions = [];
  if (q.ativo) {
    const pai = db.select({ id: ativos.id }).from(ativos).where(eq(ativos.codigo, q.ativo)).get();
    if (!pai) return { items: [], total: 0 };
    conditions.push(eq(subAtivos.ativo_pai_id, pai.id));
  }
  if (q.classe) conditions.push(eq(subAtivos.classe, q.classe as any));
  const where = conditions.length ? and(...conditions) : undefined;
  const items = db.select().from(subAtivos).where(where).all();
  return { items, total: items.length };
}