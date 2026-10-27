import { eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { pneus, ativos } from '@force/db/schema';

export function listar(q: { ativo?: string }) {
  if (!q.ativo) {
    const items = db.select().from(pneus).all();
    return { items, total: items.length };
  }
  const pai = db.select({ id: ativos.id }).from(ativos).where(eq(ativos.codigo, q.ativo)).get();
  if (!pai) return { items: [], total: 0 };
  const items = db.select().from(pneus).where(eq(pneus.ativo_pai_id, pai.id)).all();
  return { items, total: items.length };
}