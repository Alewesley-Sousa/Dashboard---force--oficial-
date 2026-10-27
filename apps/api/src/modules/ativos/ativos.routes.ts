import { Hono } from 'hono';
import * as service from './ativos.service.js';
import { notFound } from '../../shared/errors.js';

const ativosRoutes = new Hono();

ativosRoutes.get('/', (c) => {
  const items = service.listarAtivos({
    contrato: c.req.query('contrato'),
    classe: c.req.query('classe'),
    tipo_posse: c.req.query('tipo_posse') as any,
    busca: c.req.query('busca'),
  });
  return c.json(items);
});

ativosRoutes.get('/por-contrato-classe', (c) =>
  c.json(service.contarPorContratoEClasse()),
);

ativosRoutes.get('/:codigo', (c) => {
  const ativo = service.buscarAtivoPorCodigo(c.req.param('codigo'));
  if (!ativo) throw notFound(`Ativo ${c.req.param('codigo')} não encontrado`);
  return c.json(ativo);
});

export default ativosRoutes;