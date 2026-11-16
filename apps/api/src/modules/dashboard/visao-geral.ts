/** KPIs e distribuição por classe do dashboard. */
import { and, eq, sql, inArray, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, eventos } from '@force/db/schema';
import type { Classe } from '@force/shared';
import type { Filtros } from './dashboard.schemas.js';
import { CLASSE_VAZIA, resolverFoco } from './helpers.js';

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
