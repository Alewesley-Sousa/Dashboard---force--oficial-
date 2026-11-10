import { Hono } from 'hono';
import * as service from './eventos.service.js';
import { comCodigos } from './eventos.service.js';
import { EventoCreateSchema, EventoUpdateSchema } from '@force/shared';
import { notFound, badRequest } from '../../shared/errors.js';

const r = new Hono();

r.get('/', (c) =>
  c.json(
    service.listar({
      ativo: c.req.query('ativo'),
      sub_ativo: c.req.query('sub_ativo'),
      incluirExcluidos: c.req.query('incluirExcluidos') === 'true',
      somenteExcluidos: c.req.query('somenteExcluidos') === 'true',
    }),
  ),
);

r.get('/:idOuCodigo', (c) => {
  const item = service.buscarPorIdOuCodigo(
    c.req.param('idOuCodigo'),
    c.req.query('incluirExcluido') === 'true',
  );
  if (!item) throw notFound(`Evento "${c.req.param('idOuCodigo')}" não encontrado`);
  return c.json(comCodigos([item])[0]);
});

r.post('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = EventoCreateSchema.parse(body);
  return c.json(service.criar(dados), 201);
});

r.patch('/:idOuCodigo', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = EventoUpdateSchema.parse(body);
  return c.json(service.atualizar(c.req.param('idOuCodigo'), dados));
});

r.delete('/:idOuCodigo', (c) => c.json(service.excluirSoft(c.req.param('idOuCodigo'))));

r.post('/:idOuCodigo/restaurar', (c) => c.json(service.restaurar(c.req.param('idOuCodigo'))));

export default r;