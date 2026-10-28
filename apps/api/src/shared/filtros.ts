import { isNull, type SQL } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';

/**
 * Filtro padrão: só registros não excluídos.
 * Uso: `.where(naoExcluido(ativos))` ou combinar com `and(...)`.
 */
export function naoExcluido(tabela: { excluido_em: SQLiteColumn }): SQL {
  return isNull(tabela.excluido_em);
}