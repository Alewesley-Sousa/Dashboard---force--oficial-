import { Hono } from 'hono';
import * as service from './sub-ativos.service.js';
import { SubAtivoCreateSchema, SubAtivoUpdateSchema } from '@force/shared';
import { notFound, badRequest } from '../../shared/errors.js';

const r = new Hono();

/* LISTAR */
r.get('/', (c) => {
  const page = Number(c.req.query('page')) || 1;
  const pageSize = Number(c.req.query('pageSize')) || 20;
  return c.json(
    service.listar({
      ativo: c.req.query('ativo'),
      classe: c.req.query('classe'),
      incluirExcluidos: c.req.query('incluirExcluidos') === 'true',
      somenteExcluidos: c.req.query('somenteExcluidos') === 'true',
      page,
      pageSize,
    }),
  );
});

/* OPÇÕES (ativos para combobox + sugestões) */
r.get('/opcoes', (c) => c.json(service.obterOpcoes()));

/* PRÓXIMO CÓDIGO */
r.get('/proximo-codigo', (c) => c.json({ codigo: service.proximoCodigo() }));

/* BUSCAR */
r.get('/:codigo', (c) => {
  const item = service.buscarPorCodigo(
    c.req.param('codigo'),
    c.req.query('incluirExcluido') === 'true',
  );
  if (!item) throw notFound(`Sub-ativo "${c.req.param('codigo')}" não encontrado`);
  return c.json(item);
});

/* CRIAR */
r.post('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = SubAtivoCreateSchema.parse(body);
  return c.json(service.criar(dados), 201);
});

/* ATUALIZAR */
r.patch('/:codigo', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = SubAtivoUpdateSchema.parse(body);
  return c.json(service.atualizar(c.req.param('codigo'), dados));
});

/* EXCLUIR (soft) */
r.delete('/:codigo', (c) => c.json(service.excluirSoft(c.req.param('codigo'))));

/* RESTAURAR */
r.post('/:codigo/restaurar', (c) => c.json(service.restaurar(c.req.param('codigo'))));

export default r;