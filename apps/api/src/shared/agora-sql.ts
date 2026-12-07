import { sql } from 'drizzle-orm';

/** Valor SQL "agora" (UTC) para colunas de texto de data; use em `.set({ atualizado_em: agoraSql() })`. */
export const agoraSql = () => sql`(datetime('now'))` as unknown as string;
