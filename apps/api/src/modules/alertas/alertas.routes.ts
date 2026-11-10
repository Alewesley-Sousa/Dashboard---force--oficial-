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
  return c.json(service.avaliar(regra, service.criarContexto()));
});

/** Central de alertas: todos os itens de cada alerta ativo, com o estado de cada um. */
r.get('/central', (c) => c.json({ alertas: service.montarCentral(), adiar_dias: service.DIAS_ADIAMENTO }));

r.post('/:id/baixas', async (c) => {
  const corpo = await lerBody(c);
  const tipo = corpo.tipo;
  if (tipo !== 'adiado' && tipo !== 'tratado') throw badRequest('Tipo inválido');
  if (typeof corpo.item !== 'string') throw badRequest('Informe o item');
  const dias = typeof corpo.dias === 'number' ? corpo.dias : undefined;
  service.darBaixa(lerId(c.req.param('id')), corpo.item, tipo, dias);
  return c.body(null, 204);
});

r.delete('/:id/baixas', (c) => {
  const item = c.req.query('item');
  if (!item) throw badRequest('Informe o item');
  service.desfazerBaixa(lerId(c.req.param('id')), item);
  return c.body(null, 204);
});

r.post('/', async (c) => c.json(service.criar(await lerBody(c)), 201));

r.patch('/:id', async (c) => c.json(service.atualizar(lerId(c.req.param('id')), await lerBody(c))));

r.delete('/:id', (c) => {
  service.excluir(lerId(c.req.param('id')));
  return c.body(null, 204);
});

export default r;
