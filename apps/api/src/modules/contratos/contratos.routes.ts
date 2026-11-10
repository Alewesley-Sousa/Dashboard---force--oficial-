import { Hono } from 'hono';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, contratos } from '@force/db/schema';
import { badRequest, conflito, notFound } from '../../shared/errors.js';

const contratosRoutes = new Hono();

/**
 * Contratos. Os ativos guardam a **sigla** do contrato como texto, então
 * renomear a sigla atualiza os ativos junto, e excluir é bloqueado enquanto
 * algum ativo (inclusive na lixeira) usar o contrato.
 */

function lerCampos(body: unknown): { sigla: string; nome: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const sigla = typeof b.sigla === 'string' ? b.sigla.trim().toUpperCase() : '';
  const nome = typeof b.nome === 'string' ? b.nome.trim() : '';
  if (!sigla) throw badRequest('Informe a sigla do contrato');
  if (sigla.length > 20) throw badRequest('A sigla pode ter no máximo 20 caracteres');
  if (!nome) throw badRequest('Informe o nome do contrato');
  if (nome.length > 80) throw badRequest('O nome pode ter no máximo 80 caracteres');
  return { sigla, nome };
}

function usos(sigla: string): number {
  const r = db
    .select({ n: sql<number>`count(*)` })
    .from(ativos)
    .where(eq(ativos.contrato, sigla))
    .get();
  return Number(r?.n ?? 0);
}

function lerId(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Id inválido');
  return id;
}

/* LISTAR — com a quantidade de ativos de cada contrato */
contratosRoutes.get('/', (c) => {
  const lista = db.select().from(contratos).orderBy(asc(contratos.sigla)).all();
  const contagens = new Map(
    db
      .select({ contrato: ativos.contrato, n: sql<number>`count(*)` })
      .from(ativos)
      .groupBy(ativos.contrato)
      .all()
      .map((l) => [l.contrato, Number(l.n)]),
  );
  return c.json(lista.map((k) => ({ ...k, ativos: contagens.get(k.sigla) ?? 0 })));
});

contratosRoutes.post('/', async (c) => {
  const { sigla, nome } = lerCampos(await c.req.json().catch(() => null));
  if (db.select().from(contratos).where(eq(contratos.sigla, sigla)).get()) {
    throw conflito(`Já existe um contrato "${sigla}"`);
  }
  return c.json(db.insert(contratos).values({ sigla, nome }).returning().get(), 201);
});

contratosRoutes.patch('/:id', async (c) => {
  const id = lerId(c.req.param('id'));
  const atual = db.select().from(contratos).where(eq(contratos.id, id)).get();
  if (!atual) throw notFound('Contrato não encontrado');
  const { sigla, nome } = lerCampos(await c.req.json().catch(() => null));

  if (sigla !== atual.sigla) {
    const outro = db.select().from(contratos).where(eq(contratos.sigla, sigla)).get();
    if (outro) throw conflito(`Já existe um contrato "${sigla}"`);
  }

  const atualizado = db.transaction((tx) => {
    if (sigla !== atual.sigla) {
      tx.update(ativos).set({ contrato: sigla }).where(eq(ativos.contrato, atual.sigla)).run();
    }
    return tx.update(contratos).set({ sigla, nome }).where(eq(contratos.id, id)).returning().get();
  });
  return c.json(atualizado);
});

contratosRoutes.delete('/:id', (c) => {
  const id = lerId(c.req.param('id'));
  const atual = db.select().from(contratos).where(eq(contratos.id, id)).get();
  if (!atual) throw notFound('Contrato não encontrado');
  const n = usos(atual.sigla);
  if (n > 0) {
    throw conflito(
      `O contrato ${atual.sigla} é usado por ${n} ativo${n > 1 ? 's' : ''} (incluindo a lixeira). Mude o contrato desses ativos antes de excluir.`,
    );
  }
  db.delete(contratos).where(eq(contratos.id, id)).run();
  return c.body(null, 204);
});

export default contratosRoutes;
