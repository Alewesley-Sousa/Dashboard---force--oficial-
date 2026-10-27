import { Hono } from 'hono';
import * as service from './pneus.service.js';
const r = new Hono();
r.get('/', (c) => c.json(service.listar({ ativo: c.req.query('ativo') })));
export default r;