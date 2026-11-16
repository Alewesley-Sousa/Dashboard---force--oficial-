/** Top ativos e sub-ativos por criticidade. */
import { and, eq, sql, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, eventos } from '@force/db/schema';
import { ORDEM_CLASSE } from '@force/shared';
import type { Classe } from '@force/shared';
import type { Filtros } from './dashboard.schemas.js';
import { diasDesde, resolverFoco } from './helpers.js';

/* ============================================================
   TOP ATIVOS / SUB-ATIVOS
   ============================================================ */
export function obterTopAtivos(f: Filtros) {
  const foco = resolverFoco(f.foco);

  if (foco) {
    const row = db.select().from(ativos).where(eq(ativos.id, foco.id)).get();
    if (!row) return { itens: [] };

    const dataMaisAntiga = db
      .select({ d: sql<string>`min(${eventos.data_evento})` })
      .from(eventos)
      .where(and(eq(eventos.ativo_id, row.id), isNull(eventos.excluido_em)))
      .get()?.d ?? null;

    return {
      itens: [{
        id: row.id,
        codigo: row.codigo,
        placa: row.placa,
        ativoPai: null,
        classe: (row.classe ?? 'ND') as Classe,
        classeCalculada: (row.classe_calculada ?? null) as Classe | null,
        disponivel: row.disponivel,
        contrato: row.contrato,
        diasEmAberto: diasDesde(dataMaisAntiga),
        recomendacao: row.pendencias_abertas,
        dataEventoMaisAntigo: dataMaisAntiga,
      }],
    };
  }

  const conds = [isNull(ativos.excluido_em), sql`${ativos.classe} IN ('D','C')`];
  if (f.contrato) conds.push(eq(ativos.contrato, f.contrato));
  if (f.classe) conds.push(eq(ativos.classe, f.classe));
  const where = and(...conds);

  const rows = db
    .select({
      id: ativos.id,
      codigo: ativos.codigo,
      placa: ativos.placa,
      classe: ativos.classe,
      classeCalculada: ativos.classe_calculada,
      disponivel: ativos.disponivel,
      contrato: ativos.contrato,
      recomendacao: ativos.pendencias_abertas,
      dataMaisAntiga: sql<string>`(
        SELECT MIN(${eventos.data_evento})
        FROM ${eventos}
        WHERE ${eventos.ativo_id} = ${ativos.id}
          AND ${eventos.excluido_em} IS NULL
      )`,
    })
    .from(ativos)
    .where(where)
    .all();

  rows.sort((a, b) => {
    const classeA = (a.classe ?? 'ND') as Classe;
    const classeB = (b.classe ?? 'ND') as Classe;
    const oa = ORDEM_CLASSE[classeA];
    const ob = ORDEM_CLASSE[classeB];
    if (oa !== ob) return oa - ob;
    const da = a.dataMaisAntiga ?? '9999-12-31';
    const db2 = b.dataMaisAntiga ?? '9999-12-31';
    return da.localeCompare(db2);
  });

  return {
    itens: rows.slice(0, 7).map((r) => ({
      id: r.id,
      codigo: r.codigo,
      placa: r.placa,
      ativoPai: null,
      classe: (r.classe ?? 'ND') as Classe,
      classeCalculada: (r.classeCalculada ?? null) as Classe | null,
      disponivel: r.disponivel,
      contrato: r.contrato,
      diasEmAberto: diasDesde(r.dataMaisAntiga),
      recomendacao: r.recomendacao,
      dataEventoMaisAntigo: r.dataMaisAntiga,
    })),
  };
}

export function obterTopSubativos(f: Filtros) {
  const foco = resolverFoco(f.foco);

  const conds = [isNull(subAtivos.excluido_em)];
  if (foco) {
    conds.push(eq(subAtivos.ativo_pai_id, foco.id));
  } else {
    if (f.contrato) conds.push(eq(ativos.contrato, f.contrato));
    if (f.classe) conds.push(eq(subAtivos.classe, f.classe));
    conds.push(sql`${subAtivos.classe} IN ('D','C')`);
  }
  const where = and(...conds);

  const rows = db
    .select({
      id: subAtivos.id,
      codigo: subAtivos.codigo,
      classe: subAtivos.classe,
      classeCalculada: subAtivos.classe_calculada,
      disponivel: subAtivos.disponivel,
      contrato: ativos.contrato,
      recomendacao: subAtivos.observacoes,
      paiCodigo: ativos.codigo,
      dataMaisAntiga: sql<string>`(
        SELECT MIN(${eventos.data_evento})
        FROM ${eventos}
        WHERE ${eventos.sub_ativo_id} = ${subAtivos.id}
          AND ${eventos.excluido_em} IS NULL
      )`,
    })
    .from(subAtivos)
    .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
    .where(where)
    .all();

  rows.sort((a, b) => {
    const classeA = (a.classe ?? 'ND') as Classe;
    const classeB = (b.classe ?? 'ND') as Classe;
    const oa = ORDEM_CLASSE[classeA];
    const ob = ORDEM_CLASSE[classeB];
    if (oa !== ob) return oa - ob;
    const da = a.dataMaisAntiga ?? '9999-12-31';
    const db2 = b.dataMaisAntiga ?? '9999-12-31';
    return da.localeCompare(db2);
  });

  const limite = foco ? rows.length : 7;
  return {
    itens: rows.slice(0, limite).map((r) => ({
      id: r.id,
      codigo: r.codigo,
      placa: null,
      ativoPai: r.paiCodigo,
      classe: (r.classe ?? 'ND') as Classe,
      classeCalculada: (r.classeCalculada ?? null) as Classe | null,
      disponivel: r.disponivel,
      contrato: r.contrato,
      diasEmAberto: diasDesde(r.dataMaisAntiga),
      recomendacao: r.recomendacao,
      dataEventoMaisAntigo: r.dataMaisAntiga,
    })),
  };
}
