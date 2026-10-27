import { Hono } from 'hono';
import * as service from './eventos.service.js';
const r = new Hono();
r.get('/', (c) => c.json(service.listar({ ativo: c.req.query('ativo'), sub_ativo: c.req.query('sub_ativo') })));
export default r;