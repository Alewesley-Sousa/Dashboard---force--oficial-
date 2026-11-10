/**
 * @module @force/db/client
 *
 * Instância singleton do Drizzle (`db`) sobre SQLite (better-sqlite3).
 *
 * **Configuração:**
 * - **WAL mode** — melhora concorrência de leitura/escrita (permite
 *   múltiplos leitores + 1 escritor simultâneo)
 * - **foreign_keys ON** — SQLite não ativa FK por padrão; habilitamos
 *   manualmente pra que `ON DELETE CASCADE` funcione
 *
 * **Caminho do banco (`DATABASE_PATH`):**
 * 1. Se a variável de ambiente `DATABASE_PATH` existir, usa ela (relativa ao
 *    diretório de execução, ou absoluta).
 * 2. Senão, usa `<raiz do repo>/data/force.sqlite`, calculado a partir do
 *    **arquivo** (não do diretório de execução), então não muda conforme
 *    de onde o `pnpm` foi chamado.
 *
 * A pasta do arquivo é criada se não existir. O CLI do Drizzle
 * (`drizzle.config.ts`) lê a mesma variável `DATABASE_PATH`.
 *
 * **Uso no consumidor:**
 * ```ts
 * import { db } from '@force/db';
 * import { ativos } from '@force/db/schema';
 *
 * const lista = db.select().from(ativos).where(...).all();
 * ```
 */

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';

/** packages/db/src → raiz do repositório. */
const RAIZ_REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

/** Caminho absoluto do arquivo SQLite em uso. */
export const DATABASE_PATH = process.env.DATABASE_PATH
  ? path.resolve(process.env.DATABASE_PATH)
  : path.join(RAIZ_REPO, 'data', 'force.sqlite');

mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

/** Conexão bruta (usada p/ backup online via `sqlite.backup()`). */
export const sqlite: Database.Database = new Database(DATABASE_PATH);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });