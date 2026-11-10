import { readFileSync } from 'node:fs';
import { Hono } from 'hono';
import { notFound } from '../../shared/errors.js';
import * as service from './backup.service.js';

const r = new Hono();

r.get('/', (c) =>
  c.json({
    banco: service.statusDoBanco(),
    config: {
      intervalo_horas: service.configBackup().intervaloHoras,
      manter: service.configBackup().manter,
      pasta: service.BACKUP_DIR,
    },
    backups: service.listar(),
  }),
);

r.post('/', async (c) => c.json(await service.criarBackup('manual'), 201));

r.get('/:nome/download', (c) => {
  const nome = c.req.param('nome');
  const caminho = service.caminhoDoBackup(nome);
  if (!caminho) throw notFound('Backup não encontrado');
  let conteudo: Buffer;
  try {
    conteudo = readFileSync(caminho);
  } catch {
    throw notFound('Backup não encontrado');
  }
  return c.body(new Uint8Array(conteudo), 200, {
    'Content-Type': 'application/octet-stream',
    'Content-Disposition': `attachment; filename="${nome}"`,
  });
});

export default r;
