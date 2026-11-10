import { Hono } from 'hono';
import { CONFIG_PADRAO, FRASE_CONFIRMACAO } from '@force/shared';
import { badRequest } from '../../shared/errors.js';
import * as service from './configuracoes.service.js';

const r = new Hono();

r.get('/', (c) =>
  c.json({
    valores: service.obterConfig(),
    padroes: CONFIG_PADRAO,
    frase_confirmacao: FRASE_CONFIRMACAO,
  }),
);

/** Body: `{ valores: { chave: valor, ... }, confirmacao?: string }` */
r.put('/', async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body.valores !== 'object' || body.valores === null) {
    throw badRequest('Body inválido: esperado { valores: {...} }');
  }
  return c.json({ valores: service.salvarConfig(body.valores, body.confirmacao) });
});

/** Body: `{ confirmacao: string }` */
r.delete('/', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  return c.json({ valores: service.restaurarPadroes(body?.confirmacao) });
});

export default r;
