import { Hono } from 'hono';
import * as service from './ativos.service.js';
import { AtivoCreateSchema, AtivoUpdateSchema } from '@force/shared';
import { notFound, badRequest } from '../../shared/errors.js';

const ativosRoutes = new Hono();

/* LISTAR */
ativosRoutes.get('/', (c) => {
  const page = Number(c.req.query('page')) || 1;
  const pageSize = Number(c.req.query('pageSize')) || 20;
  return c.json(
    service.listarAtivos({
      contrato: c.req.query('contrato'),
      classe: c.req.query('classe'),
      tipo_posse: c.req.query('tipo_posse') as any,
      busca: c.req.query('busca'),
      incluirExcluidos: c.req.query('incluirExcluidos') === 'true',
      somenteExcluidos: c.req.query('somenteExcluidos') === 'true',
      page,
      pageSize,
    }),
  );
});

ativosRoutes.get('/por-contrato-classe', (c) =>
  c.json(service.contarPorContratoEClasse()),
);

/* OPÇÕES DISTINTAS */
ativosRoutes.get('/opcoes', (c) => c.json(service.obterOpcoes()));

/* PRÓXIMO CÓDIGO — deve vir antes de /:codigo */
ativosRoutes.get('/proximo-codigo', (c) => {
  const tipo_posse = c.req.query('tipo_posse');

  if (tipo_posse !== 'proprio' && tipo_posse !== 'terceirizado') {
    throw badRequest('tipo_posse deve ser "proprio" ou "terceirizado"');
  }

  return c.json({
    codigo: service.proximoCodigo(tipo_posse),
    tipo_posse,
  });
});

/* BUSCAR */
ativosRoutes.get('/:codigo', (c) => {
  const ativo = service.buscarAtivoPorCodigo(
    c.req.param('codigo'),
    c.req.query('incluirExcluido') === 'true',
  );
  if (!ativo) throw notFound(`Ativo "${c.req.param('codigo')}" não encontrado`);
  return c.json(ativo);
});

/* CRIAR */
ativosRoutes.post('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = AtivoCreateSchema.parse(body);
  return c.json(service.criarAtivo(dados), 201);
});

/* ATUALIZAR */
ativosRoutes.patch('/:codigo', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body) throw badRequest('Body JSON inválido');
  const dados = AtivoUpdateSchema.parse(body);
  return c.json(service.atualizarAtivo(c.req.param('codigo'), dados));
});

/* EXCLUIR (soft) */
ativosRoutes.delete('/:codigo', (c) => {
  return c.json(service.excluirSoft(c.req.param('codigo')));
});

/* RESTAURAR */
ativosRoutes.post('/:codigo/restaurar', (c) => {
  return c.json(service.restaurarAtivo(c.req.param('codigo')));
});

export default ativosRoutes;