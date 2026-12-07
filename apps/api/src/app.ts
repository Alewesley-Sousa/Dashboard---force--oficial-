import { OpenAPIHono } from '@hono/zod-openapi';
import { sqlite } from '@force/db/client';
import { bodyLimitMw, corsMw, errorHandler } from './shared/middleware.js';
import { cabecalhosMw, origemMw } from './shared/seguranca.js';
import { autenticarMw } from './modules/auth/auth.middleware.js';
import { auditarMw } from './modules/auditoria/auditoria.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import usuariosRoutes from './modules/usuarios/usuarios.routes.js';
import auditoriaRoutes from './modules/auditoria/auditoria.routes.js';
import importsRoutes from './modules/imports/imports.routes.js';
import ativosRoutes from './modules/ativos/ativos.routes.js';
import subAtivosRoutes from './modules/sub-ativos/sub-ativos.routes.js';
import pneusRoutes from './modules/pneus/pneus.routes.js';
import eventosRoutes from './modules/eventos/eventos.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import backupRoutes from './modules/backup/backup.routes.js';
import configuracoesRoutes from './modules/configuracoes/configuracoes.routes.js';
import alertasRoutes from './modules/alertas/alertas.routes.js';
import contratosRoutes from './modules/contratos/contratos.routes.js';
import sincronizacaoRoutes from './modules/sincronizacao/sincronizacao.routes.js';

const app = new OpenAPIHono();

// Ordem importa: cabeçalhos → CORS → origem (anti-CSRF) → limite de corpo → login/perfil → auditoria.
app.use('*', cabecalhosMw());
app.use('*', corsMw());
app.use('*', origemMw());
app.use('*', bodyLimitMw());
app.use('*', autenticarMw());
app.use('*', auditarMw());
app.onError(errorHandler);

/** Público: serve para monitoramento. Confere se o banco responde. */
app.get('/health', (c) => {
  try {
    sqlite.prepare('SELECT 1').get();
    return c.json({ status: 'ok', banco: 'ok' });
  } catch {
    return c.json({ status: 'erro', banco: 'indisponivel' }, 503);
  }
});

app.route('/auth', authRoutes);
app.route('/usuarios', usuariosRoutes);
app.route('/auditoria', auditoriaRoutes);

app.route('/imports', importsRoutes);
app.route('/ativos', ativosRoutes);
app.route('/sub-ativos', subAtivosRoutes);
app.route('/pneus', pneusRoutes);
app.route('/eventos', eventosRoutes);
app.route('/dashboard', dashboardRoutes);
app.route('/contratos', contratosRoutes);
app.route('/backup', backupRoutes);
app.route('/configuracoes', configuracoesRoutes);
app.route('/alertas', alertasRoutes);
app.route('/sincronizacao', sincronizacaoRoutes);

export default app;