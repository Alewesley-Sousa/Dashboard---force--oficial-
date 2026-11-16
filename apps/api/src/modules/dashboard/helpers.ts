/** Helpers compartilhados pelas consultas do dashboard. */
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos } from '@force/db/schema';
import { diasDesde as diasDesdeData } from '@force/shared';
import type { Classe } from '@force/shared';

export const CLASSE_VAZIA = (): Record<Classe, number> => ({ A: 0, B: 0, C: 0, D: 0, ND: 0 });

/** Dias desde a data; 0 se vazia ou inválida. "Agora" é lido a cada chamada. */
export function diasDesde(dataISO: string | null | undefined): number {
  if (!dataISO) return 0;
  const n = diasDesdeData(dataISO);
  return Number.isNaN(n) ? 0 : n;
}

export function resolverFoco(codigo?: string) {
  if (!codigo) return null;
  return db
    .select({ id: ativos.id, codigo: ativos.codigo, placa: ativos.placa, contrato: ativos.contrato })
    .from(ativos)
    .where(and(eq(ativos.codigo, codigo), isNull(ativos.excluido_em)))
    .get() ?? null;
}
