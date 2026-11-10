import { and, eq, sql, asc, inArray, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, eventos } from '@force/db/schema';
import { calcularDisponibilidade } from '@force/shared';
import type { Filtros } from './dashboard.schemas.js';

type Classe = 'A' | 'B' | 'C' | 'D' | 'ND';

const CLASSE_VAZIA = (): Record<Classe, number> => ({ A: 0, B: 0, C: 0, D: 0, ND: 0 });

/** Dias desde a data. "Agora" é lido a cada chamada (não no boot do servidor). */
function diasDesde(dataISO: string | null | undefined): number {
  if (!dataISO) return 0;
  const d = new Date(dataISO);
  if (isNaN(d.getTime())) return 0;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

function resolverFoco(codigo?: string) {
  if (!codigo) return null;
  return db
    .select({ id: ativos.id, codigo: ativos.codigo, placa: ativos.placa, contrato: ativos.contrato })
    .from(ativos)
    .where(and(eq(ativos.codigo, codigo), isNull(ativos.excluido_em)))
    .get() ?? null;
}

/* ============================================================
   KPIs
   ============================================================ */
export function obterKpis(f: Filtros) {
  const foco = resolverFoco(f.foco);

  /* ---------- MODO FOCO ---------- */
  if (foco) {
    const subs = db
      .select({ id: subAtivos.id, disponivel: subAtivos.disponivel })
      .from(subAtivos)
      .where(and(eq(subAtivos.ativo_pai_id, foco.id), isNull(subAtivos.excluido_em)))
      .all();

    const ativoRow = db
      .select({ disponivel: ativos.disponivel })
      .from(ativos)
      .where(eq(ativos.id, foco.id))
      .get();

    const eventosAtivo = db
      .select({ n: sql<number>`count(*)` })
      .from(eventos)
      .where(and(eq(eventos.ativo_id, foco.id), isNull(eventos.excluido_em)))
      .get()?.n ?? 0;

    const eventosSubs = subs.length
      ? db
          .select({ n: sql<number>`count(*)` })
          .from(eventos)
          .where(and(inArray(eventos.sub_ativo_id, subs.map((s) => s.id)), isNull(eventos.excluido_em)))
          .get()?.n ?? 0
      : 0;

    const bloqueados =
      (ativoRow && !ativoRow.disponivel ? 1 : 0) + subs.filter((s) => !s.disponivel).length;

    return {
      ativos: { valor: 1, contexto: 'Ativo em foco', contextoAtivo: false },
      subativos: { valor: subs.length, contexto: 'Vinculados ao ativo', contextoAtivo: false },
      eventos: { valor: eventosAtivo + eventosSubs, contexto: 'Eventos em aberto', contextoAtivo: false },
      bloqueados: { valor: bloqueados, contexto: 'Indisponíveis no ativo', contextoAtivo: false },
    };
  }

  /* ---------- MODO PORTFÓLIO ---------- */
  const condsBase = [isNull(ativos.excluido_em)];
  if (f.contrato) condsBase.push(eq(ativos.contrato, f.contrato));
  if (f.classe) condsBase.push(eq(ativos.classe, f.classe));
  const whereAtivos = and(...condsBase);

  const totalAtivos =
    db.select({ n: sql<number>`count(*)` }).from(ativos).where(whereAtivos).get()?.n ?? 0;

  const totalSubativos =
    db
      .select({ n: sql<number>`count(*)` })
      .from(subAtivos)
      .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
      .where(and(whereAtivos, isNull(subAtivos.excluido_em)))
      .get()?.n ?? 0;

  const totalEventos =
    db
      .select({ n: sql<number>`count(*)` })
      .from(eventos)
      .leftJoin(ativos, eq(ativos.id, eventos.ativo_id))
      .where(and(whereAtivos, isNull(eventos.excluido_em)))
      .get()?.n ?? 0;

  const condsBloq = [isNull(ativos.excluido_em), eq(ativos.disponivel, false)];
  if (f.contrato) condsBloq.push(eq(ativos.contrato, f.contrato));
  const whereBloq = and(...condsBloq);

  const totalBloqueados =
    db.select({ n: sql<number>`count(*)` }).from(ativos).where(whereBloq).get()?.n ?? 0;

  const ctxGeral = gerarContexto(f.contrato, f.classe);
  const ctxGeralAtivo = !!(f.contrato || f.classe);
  const ctxBloq = f.contrato ? `Contrato ${f.contrato}` : 'Toda a frota';
  const ctxBloqAtivo = !!f.contrato;

  return {
    ativos: { valor: totalAtivos, contexto: ctxGeral, contextoAtivo: ctxGeralAtivo },
    subativos: { valor: totalSubativos, contexto: ctxGeral, contextoAtivo: ctxGeralAtivo },
    eventos: { valor: totalEventos, contexto: ctxGeral, contextoAtivo: ctxGeralAtivo },
    bloqueados: { valor: totalBloqueados, contexto: ctxBloq, contextoAtivo: ctxBloqAtivo },
  };
}

function gerarContexto(contrato?: string, classe?: Classe): string {
  if (!contrato && !classe) return 'Toda a frota';
  if (contrato && classe) return `${contrato} · classe ${classe === 'ND' ? 'N/D' : classe}`;
  if (contrato) return `Contrato ${contrato}`;
  return `Classe ${classe === 'ND' ? 'N/D' : classe}`;
}

/* ============================================================
   DISTRIBUIÇÃO POR CLASSE
   ============================================================ */
export function obterClasses(f: Filtros) {
  const foco = resolverFoco(f.foco);

  if (foco) {
    const subs = db
      .select({ classe: subAtivos.classe })
      .from(subAtivos)
      .where(and(eq(subAtivos.ativo_pai_id, foco.id), isNull(subAtivos.excluido_em)))
      .all();

    const ativosFoco = CLASSE_VAZIA();
    const subsFoco = CLASSE_VAZIA();
    subs.forEach((s) => { subsFoco[s.classe as Classe]++; });

    return { ativos: ativosFoco, subativos: subsFoco };
  }

  const conds = [isNull(ativos.excluido_em)];
  if (f.contrato) conds.push(eq(ativos.contrato, f.contrato));
  if (f.classe) conds.push(eq(ativos.classe, f.classe));
  const where = and(...conds);

  const linhasAtivos = db
    .select({ classe: ativos.classe, n: sql<number>`count(*)` })
    .from(ativos)
    .where(where)
    .groupBy(ativos.classe)
    .all();

  const contagemAtivos = CLASSE_VAZIA();
  linhasAtivos.forEach((r) => { contagemAtivos[r.classe as Classe] += r.n; });

  const linhasSubs = db
    .select({ classe: subAtivos.classe, n: sql<number>`count(*)` })
    .from(subAtivos)
    .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
    .where(and(where, isNull(subAtivos.excluido_em)))
    .groupBy(subAtivos.classe)
    .all();

  const contagemSubs = CLASSE_VAZIA();
  linhasSubs.forEach((r) => { contagemSubs[r.classe as Classe] += r.n; });

  return { ativos: contagemAtivos, subativos: contagemSubs };
}

/* ============================================================
   MATRIZ CONTRATO × CLASSE
   ============================================================ */
export function obterContratos(f: Filtros) {
  const conds = [isNull(ativos.excluido_em)];
  if (f.classe) conds.push(eq(ativos.classe, f.classe));
  const where = and(...conds);

  const linhas = db
    .select({
      contrato: ativos.contrato,
      classe: ativos.classe,
      n: sql<number>`count(*)`,
    })
    .from(ativos)
    .where(where)
    .groupBy(ativos.contrato, ativos.classe)
    .orderBy(asc(ativos.contrato))
    .all();

  const mapa = new Map<string, Record<Classe, number>>();
  linhas.forEach((r) => {
    const chave = r.contrato ?? '(sem contrato)';
    if (!mapa.has(chave)) mapa.set(chave, CLASSE_VAZIA());
    mapa.get(chave)![r.classe as Classe] += r.n;
  });

  const itens = Array.from(mapa.entries()).map(([contrato, classes]) => {
    const total = classes.A + classes.B + classes.C + classes.D + classes.ND;
    return { contrato, classes, total };
  });

  return { itens };
}

/* ============================================================
   HEATMAP
   ============================================================ */
export function obterHeatmap(f: Filtros) {
  const conds = [isNull(ativos.excluido_em)];
  if (f.contrato) conds.push(eq(ativos.contrato, f.contrato));
  if (f.classe) conds.push(eq(ativos.classe, f.classe));
  const where = and(...conds);

  const linhas = db
    .select({
      contrato: ativos.contrato,
      classe: ativos.classe,
      n: sql<number>`count(*)`,
    })
    .from(ativos)
    .where(where)
    .groupBy(ativos.contrato, ativos.classe)
    .orderBy(asc(ativos.contrato))
    .all();

  const mapa = new Map<string, Record<Classe, number>>();
  linhas.forEach((r) => {
    const chave = r.contrato ?? '(sem contrato)';
    if (!mapa.has(chave)) mapa.set(chave, CLASSE_VAZIA());
    mapa.get(chave)![r.classe as Classe] += r.n;
  });

  const itens = Array.from(mapa.entries()).map(([contrato, classes]) => {
    const total = classes.A + classes.B + classes.C + classes.D + classes.ND;
    return { contrato, classes, total };
  });

  return { itens };
}

/* ============================================================
   DISPONIBILIDADE
   ============================================================ */
export function obterDisponibilidade(f: Filtros) {
  const foco = resolverFoco(f.foco);

  if (foco) {
    const ativoRow = db
      .select({ disponivel: ativos.disponivel, classe: ativos.classe })
      .from(ativos)
      .where(eq(ativos.id, foco.id))
      .get();

    const subs = db
      .select({ disponivel: subAtivos.disponivel, classe: subAtivos.classe })
      .from(subAtivos)
      .where(and(eq(subAtivos.ativo_pai_id, foco.id), isNull(subAtivos.excluido_em)))
      .all();

    const todos = ativoRow ? [ativoRow, ...subs] : subs;
    const disp = todos.filter((x) => x.disponivel).length;
    const indisp = todos.length - disp;
    const nd = todos.filter((x) => x.classe === 'ND').length;

    const composicao = { A: 0, B: 0, C: 0 };
    todos.forEach((x) => {
      if (x.disponivel && (x.classe === 'A' || x.classe === 'B' || x.classe === 'C')) {
        composicao[x.classe] += 1;
      }
    });

    const base = calcularDisponibilidade(disp, indisp, nd);

    return {
      ...base,
      contexto: `Ativo em foco · ${foco.codigo}${foco.placa ? ' — ' + foco.placa : ''}`,
      contextoAtivo: true,
      base: { classificados: base.total, semClassificacao: nd },
      composicao,
    };
  }

  const conds = [isNull(ativos.excluido_em)];
  if (f.contrato) conds.push(eq(ativos.contrato, f.contrato));
  const where = and(...conds);

  const linhas = db
    .select({
      disponivel: ativos.disponivel,
      classe: ativos.classe,
      n: sql<number>`count(*)`,
    })
    .from(ativos)
    .where(where)
    .groupBy(ativos.disponivel, ativos.classe)
    .all();

  let disp = 0, indisp = 0, nd = 0;
  const composicao = { A: 0, B: 0, C: 0 };

  linhas.forEach((r) => {
    if (r.disponivel) disp += r.n;
    else indisp += r.n;
    if (r.classe === 'ND') nd += r.n;
    if (r.disponivel && (r.classe === 'A' || r.classe === 'B' || r.classe === 'C')) {
      composicao[r.classe] += r.n;
    }
  });

  const base = calcularDisponibilidade(disp, indisp, nd);

  return {
    ...base,
    contexto: f.contrato ? `Contrato ${f.contrato}` : 'Toda a frota',
    contextoAtivo: !!f.contrato,
    base: { classificados: base.total, semClassificacao: nd },
    composicao,
  };
}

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

  const ordemClasse: Record<Classe, number> = { D: 0, C: 1, B: 2, A: 3, ND: 4 };

  rows.sort((a, b) => {
    const classeA = (a.classe ?? 'ND') as Classe;
    const classeB = (b.classe ?? 'ND') as Classe;
    const oa = ordemClasse[classeA];
    const ob = ordemClasse[classeB];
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

  const ordemClasse: Record<Classe, number> = { D: 0, C: 1, B: 2, A: 3, ND: 4 };

  rows.sort((a, b) => {
    const classeA = (a.classe ?? 'ND') as Classe;
    const classeB = (b.classe ?? 'ND') as Classe;
    const oa = ordemClasse[classeA];
    const ob = ordemClasse[classeB];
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