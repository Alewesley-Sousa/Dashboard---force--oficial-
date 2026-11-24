import './carregar-env.js';
import { serve } from '@hono/node-server';
import app from './app.js';
import { iniciarAgendadorBackup } from './modules/backup/backup.service.js';

const port = Number(process.env.PORT) || 3001;
console.log(`API rodando em http://localhost:${port}`);

serve({ fetch: app.fetch, port });

iniciarAgendadorBackup();
