import './carregar-env.js';
import { serve } from '@hono/node-server';
import app from './app.js';
import { contarUsuariosAtivos } from './modules/usuarios/usuarios.service.js';
import { iniciarAgendadorBackup } from './modules/backup/backup.service.js';
import { iniciarAgendadorAuditoria } from './modules/auditoria/auditoria.service.js';
import { iniciarAgendadorSincronizacao } from './modules/sincronizacao/sincronizacao.service.js';
import { validarAmbiente } from './shared/ambiente.js';
import { log } from './shared/log.js';

const problemas = validarAmbiente();
if (problemas.length > 0) {
  log.erro('Configuração inválida (apps/api/.env):');
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

const port = Number(process.env.PORT) || 3001;
// Sem HOST, escuta em todas as interfaces (como antes). Em produção, defina HOST=127.0.0.1 e publique só o proxy.
const hostname = process.env.HOST?.trim() || undefined;

serve({ fetch: app.fetch, port, hostname }, (info) => {
  log.info(`API rodando em http://${hostname ?? 'localhost'}:${info.port}${hostname ? '' : ' (todas as interfaces)'}`);
});

if (contarUsuariosAtivos() === 0) {
  log.aviso('Nenhum usuário cadastrado: ninguém consegue entrar. Crie o primeiro administrador com `pnpm usuario:criar`.');
}

iniciarAgendadorBackup();
iniciarAgendadorSincronizacao();
iniciarAgendadorAuditoria();
