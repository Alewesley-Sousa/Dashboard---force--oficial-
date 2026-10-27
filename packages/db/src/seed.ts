// packages/db/src/seed.ts
import { db } from './client.js';
import { contratos } from './schema.js';

/**
 * Seed mínimo: só popula a tabela `contratos`.
 *
 * Os dados de ativos, sub-ativos, pneus e eventos entram via
 * POST /imports/* (CSV). Isso mantém o seed idempotente e
 * deixa a planilha como fonte de verdade.
 */
async function main() {
  console.log('🌱 Populando contratos...');

  const siglas = [
    { sigla: 'SPS', nome: 'SPS' },
    { sigla: 'BNB', nome: 'BNB' },
    { sigla: 'DSEI/SESAI', nome: 'DSEI/SESAI' },
    { sigla: 'GMF', nome: 'GMF' },
    { sigla: 'SEPOG', nome: 'SEPOG' },
    { sigla: 'SESEC', nome: 'SESEC' },
    { sigla: 'SEDUC', nome: 'SEDUC' },
    { sigla: 'SSPDS', nome: 'SSPDS' },
    { sigla: 'SEEDUC/RJ', nome: 'SEEDUC/RJ' },
    { sigla: 'OSWALDO SAMYR', nome: 'OSWALDO SAMYR' },
  ];

  db.insert(contratos)
    .values(siglas)
    .onConflictDoNothing({ target: contratos.sigla })
    .run();

  const total = db.select().from(contratos).all().length;
  console.log(`✅ Contratos na base: ${total}`);
}

main().catch((err) => {
  console.error('❌ Erro no seed:', err);
  process.exit(1);
});