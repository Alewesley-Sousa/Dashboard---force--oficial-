/** Matriz contrato × classe, heatmap e disponibilidade. */
import { and, eq, sql, asc, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos } from '@force/db/schema';
import { calcularDisponibilidade } from '@force/shared';
import type { Classe } from '@force/shared';
import type { Filtros } from './dashboard.schemas.js';
import { CLASSE_VAZIA, resolverFoco } from './helpers.js';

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
