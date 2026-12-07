import { Hono } from 'hono';
import { z } from 'zod';
import { listarAuditoria } from './auditoria.service.js';

const r = new Hono();

const QuerySchema = z.object({
  usuario: z.string().max(64).optional(),
  evento: z.enum(['requisicao', 'login', 'login_falhou', 'logout', 'senha_alterada']).optional(),
  busca: z.string().max(100).optional(),
  de: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  ate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(200).default(50),
});

/** Só administradores (veja `auth/politica.ts`). */
r.get('/', (c) => c.json(listarAuditoria(QuerySchema.parse(c.req.query()))));

export default r;
