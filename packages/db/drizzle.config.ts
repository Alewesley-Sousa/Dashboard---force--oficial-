import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/schema.ts',
  out: './migrations',
  dbCredentials: {
    // Mesma variável usada por src/client.ts. Os scripts `db:*` rodam com o
    // diretório de execução em packages/db, então o padrão é <repo>/data.
    url: process.env.DATABASE_PATH ?? '../../data/force.sqlite',
  },
});