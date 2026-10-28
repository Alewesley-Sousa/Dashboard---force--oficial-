// packages/db/src/repositories/assets.ts
import { eq } from 'drizzle-orm';
import { db } from '../client.js';
import { ativos, subAtivos } from '../schema.js';

export function listAssets() {
  return db.select().from(ativos).all();
}

export function findAssetById(id: number) {
  const asset = db.select().from(ativos).where(eq(ativos.id, id)).get();
  if (!asset) return null;
  const subs = db
    .select()
    .from(subAtivos)
    .where(eq(subAtivos.ativo_pai_id, id))
    .all();
  return { ...asset, subAtivos: subs };
}

export function findAssetByCodigo(codigo: string) {
  const asset = db
    .select()
    .from(ativos)
    .where(eq(ativos.codigo, codigo))
    .get();
  if (!asset) return null;
  const subs = db
    .select()
    .from(subAtivos)
    .where(eq(subAtivos.ativo_pai_id, asset.id))
    .all();
  return { ...asset, subAtivos: subs };
}

