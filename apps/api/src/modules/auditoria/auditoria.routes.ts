import { Hono } from 'hono';
import { z } from 'zod';
import { ipDoCliente } from '../../shared/seguranca.js';
import {
  EVENTOS_AUDITORIA,
  exportarAuditoriaCsv,
  listarAuditoria,
  registrarAuditoria,
  verificarIntegridade,
} from './auditoria.service.js';

const r = new Hono();

const FiltroSchema = z.object({
  usuario: z.string().max(64).optional(),
  evento: z.enum(EVENTOS_AUDITORIA).optional(),
  busca: z.string().max(100).optional(),
  de: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  ate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
const QuerySchema = FiltroSchema.extend({
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(200).default(50),
});

/** Só administradores (veja `auth/politica.ts`). */
r.get('/', (c) => c.json(listarAuditoria(QuerySchema.parse(c.req.query()))));

r.get('/integridade', (c) => c.json(verificarIntegridade()));

r.get('/exportar.csv', (c) => {
  const filtro = FiltroSchema.parse(c.req.query());
  const { csv, linhas } = exportarAuditoriaCsv(filtro);
  const usuario = c.get('usuario');
  // Exportar a trilha também fica registrado: quem levou os dados e quando.
  registrarAuditoria({
    evento: 'exportacao',
    usuario_id: usuario.id,
    usuario_login: usuario.login,
    metodo: 'GET',
    rota: '/auditoria/exportar.csv',
    caminho: c.req.path,
    status: 200,
    ip: ipDoCliente(c),
    detalhes: { resumo: `Exportou ${linhas} registro(s) da auditoria em CSV` },
  });
  const nome = `auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nome}"`,
      'Cache-Control': 'no-store',
    },
  });
});

export default r;
