import { and, eq, like, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos } from '@force/db/schema';

export function listarAtivos(q: {
  contrato?: string;
  classe?: string;
  tipo_posse?: 'proprio' | 'terceirizado';
  busca?: string;
}) {
  const conditions = [];
  if (q.contrato) conditions.push(eq(ativos.contrato, q.contrato));
  if (q.classe) conditions.push(eq(ativos.classe, q.classe as any));
  if (q.tipo_posse) conditions.push(eq(ativos.tipo_posse, q.tipo_posse));
  if (q.busca) conditions.push(like(ativos.codigo, `%${q.busca}%`));

  const where = conditions.length ? and(...conditions) : undefined;

  const items = db.select().from(ativos).where(where).all();
  const total = db
    .select({ count: sql<number>`count(*)` })
    .from(ativos)
    .where(where)
    .get()?.count ?? 0;

  return { items, total };
}

export function buscarAtivoPorCodigo(codigo: string) {
  const ativo = db.select().from(ativos).where(eq(ativos.codigo, codigo)).get();
  if (!ativo) return null;
  const subs = db.select().from(subAtivos).where(eq(subAtivos.ativo_pai_id, ativo.id)).all();
  return { ...ativo, subAtivos: subs };
}

export function contarPorContratoEClasse() {
  return db
    .select({
      contrato: ativos.contrato,
      classe: ativos.classe,
      total: sql<number>`count(*)`,
    })
    .from(ativos)
    .groupBy(ativos.contrato, ativos.classe)
    .all();
}