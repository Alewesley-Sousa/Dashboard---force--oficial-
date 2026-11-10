import { Hono } from 'hono';
import { asc } from 'drizzle-orm';
import { db } from '@force/db/client';
import { contratos } from '@force/db/schema';

const contratosRoutes = new Hono();

/* LISTAR — contratos cadastrados (siglas usadas nos ativos) */
contratosRoutes.get('/', (c) =>
  c.json(db.select().from(contratos).orderBy(asc(contratos.sigla)).all()),
);

export default contratosRoutes;
