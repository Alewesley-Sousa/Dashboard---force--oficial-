/**
 * Carrega `apps/api/.env`, se existir, antes de qualquer outro módulo.
 * Deve ser o primeiro import do `server.ts` (alguns módulos leem variáveis ao carregar).
 * Variáveis já definidas no ambiente têm prioridade sobre o arquivo.
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const caminho = fileURLToPath(new URL('../.env', import.meta.url));

if (existsSync(caminho) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(caminho);
}
