/**
 * Limpa os dados do banco, mantendo as tabelas (e as migrações aplicadas).
 *
 *   pnpm db:reset          apaga ativos, sub-ativos, pneus, eventos, contratos e o histórico
 *                          de sincronização; mantém Configurações e regras de alerta
 *   pnpm db:reset --tudo   apaga também Configurações e regras de alerta
 *
 * Pede confirmação digitada no terminal. Faça um backup antes (Configurações → Backup).
 */
import { createInterface } from 'node:readline/promises';
import { sqlite, DATABASE_PATH } from './client.js';

const PRESERVADAS_PADRAO = ['configuracoes', 'alertas_regras'];
const SEMPRE_PRESERVADAS = ['__drizzle_migrations'];
const tudo = process.argv.includes('--tudo');

const tabelas = (
  sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as Array<{ name: string }>
)
  .map((t) => t.name)
  .filter((n) => !SEMPRE_PRESERVADAS.includes(n) && (tudo || !PRESERVADAS_PADRAO.includes(n)));

function contar(nome: string): number {
  return (sqlite.prepare(`SELECT COUNT(*) AS n FROM "${nome}"`).get() as { n: number }).n;
}

async function main() {
  console.log(`Banco: ${DATABASE_PATH}\n`);
  if (tabelas.length === 0) {
    console.log('Nenhuma tabela para limpar.');
    return;
  }
  console.log('Serão apagados os registros de:');
  for (const t of tabelas) console.log(`  - ${t} (${contar(t)} registros)`);
  if (!tudo) console.log(`\nSerão mantidas: ${PRESERVADAS_PADRAO.join(', ')} (use --tudo para apagar também).`);
  console.log('\nEsta ação NÃO pode ser desfeita. Se a API estiver rodando, pare-a antes.\n');

  if (!process.stdin.isTTY) {
    console.error('Confirmação indisponível: rode este comando direto no terminal.');
    process.exitCode = 1;
    return;
  }

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const resposta = (await rl.question('Para confirmar, digite LIMPAR: ')).trim();
  rl.close();

  if (resposta !== 'LIMPAR') {
    console.log('Cancelado. Nada foi apagado.');
    return;
  }

  sqlite.pragma('foreign_keys = OFF');
  sqlite.transaction(() => {
    for (const t of tabelas) sqlite.prepare(`DELETE FROM "${t}"`).run();
    // Reinicia os contadores de id das tabelas limpas.
    const marcadores = tabelas.map(() => '?').join(',');
    sqlite.prepare(`DELETE FROM sqlite_sequence WHERE name IN (${marcadores})`).run(...tabelas);
  })();
  sqlite.pragma('foreign_keys = ON');
  sqlite.exec('VACUUM');

  console.log('\nBanco limpo.');
}

void main();
