import { Hono, type Context } from 'hono';
import { badRequest } from '../../shared/errors.js';
import * as service from './alertas.service.js';

const r = new Hono();

function lerId(valor: string | undefined): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Id inválido');
  return id;
}

async function lerBody(c: Context): Promise<Record<string, unknown>> {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== 'object') throw badRequest('Body JSON inválido');
  return body as Record<string, unknown>;
}

r.get('/', (c) => c.json({ items: service.listar() }));

/** Simula uma regra (ainda não salva) e devolve quantos itens ela pegaria. */
r.post('/testar', async (c) => {
  const regra = service.validarOuFalhar(await lerBody(c));
  return c.json(service.avaliar(regra));
});

r.post('/', async (c) => c.json(service.criar(await lerBody(c)), 201));

r.patch('/:id', async (c) => c.json(service.atualizar(lerId(c.req.param('id')), await lerBody(c))));

r.delete('/:id', (c) => {
  service.excluir(lerId(c.req.param('id')));
  return c.body(null, 204);
});

export default r;
