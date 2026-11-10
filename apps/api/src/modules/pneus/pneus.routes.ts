import { Hono } from 'hono';
import * as service from './pneus.service.js';
import { PneuCreateSchema, PneuUpdateSchema } from '@force/shared';
import { notFound, badRequest } from '../../shared/errors.js';

const r = new Hono();

function num(v: string | undefined): number | undefined {
  if (v === undefined || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

r.get('/', (c) => {
  const page = Number(c.req.query('page')) || 1;
  const pageSize = Number(c.req.query('pageSize')) || 20;
  const situacaoRaw = c.req.query('situacao');
  const situacao =
    situacaoRaw === 'estoque' || situacaoRaw === 'instalados'
      ? situacaoRaw
      : undefined;

  return c.json(
    service.listar({
      ativo: c.req.query('ativo'),
      eixo: c.req.query('eixo'),
      lado: c.req.query('lado'),
      dotMin: num(c.req.query('dotMin')),
      dotMax: num(c.req.query('dotMax')),
      sulcoMin: num(c.req.query('sulcoMin')),
      sulcoMax: num(c.req.query('sulcoMax')),
      situacao,
      incluirExcluidos: c.req.query('incluirExcluidos') === 'true',
      somenteExcluidos: c.req.query('somenteExcluidos') === 'true',
      page,
      pageSize,
    }),
  );
});

r.get('/opcoes', (c) => c.json(service.obterOpcoes()));
r.get('/proximo-codigo', (c) => c.json({ codigo: service.proximoCodigo() }));

r.get('/:codigo', (c) => {
  const item = service.buscarPorCodigo(
    c.req.param('codigo'),
    c.req.query('incluirExcluido') === 'true',
  );
  if (!item) throw notFound(`Pneu "${c.req.param('codigo')}" não encontrado`);
  return c.json(item);
});

r.post('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = PneuCreateSchema.parse(body);
  return c.json(service.criar(dados), 201);
});

r.patch('/:codigo', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = PneuUpdateSchema.parse(body);
  return c.json(service.atualizar(c.req.param('codigo'), dados));
});

r.delete('/:codigo', (c) => c.json(service.excluirSoft(c.req.param('codigo'))));
r.post('/:codigo/restaurar', (c) => c.json(service.restaurar(c.req.param('codigo'))));

export default r;