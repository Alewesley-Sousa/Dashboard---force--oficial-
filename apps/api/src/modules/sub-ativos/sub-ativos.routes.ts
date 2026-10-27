import { Hono } from 'hono';
import * as service from './sub-ativos.service.js';
const r = new Hono();
r.get('/', (c) => c.json(service.listar({ ativo: c.req.query('ativo'), classe: c.req.query('classe') })));
export default r;