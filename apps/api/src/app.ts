import { OpenAPIHono } from '@hono/zod-openapi';
import { bodyLimitMw, corsMw, errorHandler } from './shared/middleware.js';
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

app.use('*', corsMw());
app.use('*', bodyLimitMw());
app.onError(errorHandler);

app.get('/health', (c) => c.json({ status: 'ok' }));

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