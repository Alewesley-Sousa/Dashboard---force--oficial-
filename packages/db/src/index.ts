/**
 * @module @force/db
 *
 * Ponto de entrada do pacote `@force/db`.
 *
 * Reúne duas camadas, na ordem de dependência:
 *
 * 1. **schema** — definição das 5 tabelas (Drizzle SQLite). Fonte de verdade
 *    dos tipos. Não importa nada de outro módulo do pacote.
 * 2. **client** — instância do Drizzle (`db`), exportada como singleton.
 *    Importa o schema pra tipar as queries. Configura WAL e FK no SQLite.
 *
 * **O consumidor (`apps/api`) importa:**
 * - `import { db } from '@force/db'` — pra queries diretas
 * - `import { ativos, pneus } from '@force/db'` — pra usar nas queries
 * - `import * as schema from '@force/db/schema'` — pra Drizzle tipado
 *
 * **Repositórios não ficam aqui.** Cada módulo da API
 * (`apps/api/src/modules/<entidade>/<entidade>.service.ts`) faz suas
 * queries direto via `db.select()`. Este pacote só expõe **schema**
 * (estrutura) e **client** (conexão), nunca lógica de negócio.
 */

export * from './schema.js';
export * from './client.js';