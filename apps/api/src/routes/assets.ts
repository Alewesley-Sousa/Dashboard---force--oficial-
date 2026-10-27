import { Hono } from 'hono';
import { listAssets, findAssetByCodigo } from '@force/db';

export const assetsRoutes = new Hono();

// GET /ativos
assetsRoutes.get('/', (c) => {
  const all = listAssets();
  return c.json({ data: all, total: all.length });
});

// GET /ativos/:codigo
assetsRoutes.get('/:codigo', (c) => {
  const { codigo } = c.req.param();
  const asset = findAssetByCodigo(codigo);
  if (!asset) {
    return c.json({ error: 'Ativo não encontrado' }, 404);
  }
  return c.json(asset);
});