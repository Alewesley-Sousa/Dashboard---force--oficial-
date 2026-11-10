/**
 * @module @force/db/seed
 *
 * Script de seed executável via `pnpm --filter @force/db seed`.
 *
 * **Escopo:** popula apenas a tabela `contratos` (10 siglas fixas).
 * Ativos, sub-ativos, pneus e eventos entram via `POST /imports/*`
 * (planilha CSV/Excel), mantendo o seed **idempotente** e a planilha
 * como fonte de verdade.
 *
 * **Idempotência:** usa `onConflictDoNothing` no `sigla`, então rodar
 * duas vezes não duplica registros nem falha.
 *
 * **Não remove dados existentes.** Se um contrato já existe com outro
 * `nome`, mantém o antigo. Atualização de nome precisa ser manual.
 *
 * **Uso:**
 * ```powershell
 * pnpm --filter @force/db seed
 * ```
 *
 * **Pré-requisito:** o banco precisa existir (`pnpm --filter @force/db migrate`
 * rodou pelo menos uma vez). Se o arquivo `.sqlite` não existir, o SQLite
 * cria vazio, mas as tabelas não estarão lá — o insert vai falhar.
 */

import { db } from './client.js';
import { contratos } from './schema.js';

// ... (código idêntico ao atual)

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