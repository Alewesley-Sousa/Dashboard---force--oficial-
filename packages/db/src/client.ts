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
 * - **DB path** — `../../data/force.sqlite` (relativo ao **CWD** do processo)
 *
 * ⚠️ **Atenção ao path:** ele é relativo ao **diretório de execução**,
 * não ao arquivo. Se o `pnpm dev` rodar de `apps/api`, o banco fica em
 * `<repo>/data/force.sqlite`. Se rodar de `apps/web` ou de `packages/db`,
 * o path resolve pra outro lugar — e o SQLite **cria um banco vazio
 * silenciosamente** se o arquivo não existir.
 *
 * **Mitigação futura:** trocar por `process.env.DATABASE_PATH ??
 * path.resolve(__dirname, '../../data/force.sqlite')` numa fase de
 * hardening. Hoje funciona porque o `apps/api` sempre é o entrypoint.
 *
 * **Uso no consumidor:**
 * ```ts
 * import { db } from '@force/db';
 * import { ativos } from '@force/db/schema';
 *
 * const lista = db.select().from(ativos).where(...).all();
 * ```
 */

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.js';

// ... (código idêntico ao atual)

const sqlite = new Database('../../data/force.sqlite');
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });