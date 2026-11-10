// apps/api/src/modules/dashboard/notificacoes.ts
import { Hono } from 'hono';
import { and, isNull, isNotNull, eq, gt, lt, sql } from 'drizzle-orm';
import { db } from '@force/db';
import { ativos, eventos, pneus, subAtivos } from '@force/db/schema';

/* ============================================================
   CONSTANTES DE REGRA DE NEGÓCIO
   ============================================================ */

const SULCO_CRITICO_MM = 3;
const SULCO_ATENCAO_MM = 5;
const DOT_VENCIDO_ANOS = 5;
const DOT_ATENCAO_ANOS = 4;
const LIXEIRA_ANTIGA_DIAS = 30;
const EVENTO_VENCENDO_DIAS = 7;

/* ============================================================
   HELPERS
   ============================================================ */

/** Fuso em que "hoje" é calculado (o servidor roda em UTC; a operação é no Brasil). */
const FUSO_APP = process.env.APP_TIMEZONE ?? 'America/Sao_Paulo';

const formatadorData = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO_APP,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Data (YYYY-MM-DD) de um instante, no fuso da aplicação. */
function dataISONoFuso(d: Date): string {
  return formatadorData.format(d);
}

function hojeISO(): string {
  return dataISONoFuso(new Date());
}

function daquiXDiasISO(dias: number): string {
  return dataISONoFuso(new Date(Date.now() + dias * 86_400_000));
}

/** Dias inteiros entre duas datas YYYY-MM-DD (sem influência de fuso/hora). */
function diasEntre(deISO: string, ateISO: string): number {
  const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return Math.round((ms(ateISO) - ms(deISO)) / 86_400_000);
}

/** Converte DOT "WWYY" (ex: "2318" = semana 23 de 2018) para Date. */
function parseDOT(dot: string | null | undefined): Date | null {
  if (!dot) return null;
  const limpo = String(dot).replace(/\D/g, '');
  if (limpo.length !== 4) return null;
  const semana = Number(limpo.slice(0, 2));
  const ano2 = Number(limpo.slice(2, 4));
  if (semana < 1 || semana > 53) return null;
  const ano = 2000 + ano2;
  const base = new Date(ano, 0, 1);
  base.setDate(base.getDate() + (semana - 1) * 7);
  return base;
}

function anosDesde(d: Date): number {
  const diffMs = Date.now() - d.getTime();
  return diffMs / (365.25 * 86400000);
}

/* ============================================================
   ROTA
   ============================================================ */

type EventoVencendoRow = {
  id: number;
  codigo: string | null;
  tipo: string;
  descricao: string | null;
  prazo: string | null;
};

export const notificacoesRouter = new Hono();

notificacoesRouter.get('/', async (c) => {
  const hoje = hojeISO();
  const limite7d = daquiXDiasISO(EVENTO_VENCENDO_DIAS);

  /* ---------- EVENTOS ---------- */

  const eventosVencidos = await db
    .select({ n: sql<number>`count(*)` })
    .from(eventos)
    .where(
      and(
        isNull(eventos.excluido_em),
        isNotNull(eventos.prazo),
        lt(eventos.prazo, hoje),
        sql`${eventos.status} != 'fechado'`,
      ),
    );

  const eventosVencendo = await db
    .select({
      id: eventos.id,
      codigo: eventos.codigo,
      tipo: eventos.tipo,
      descricao: eventos.descricao,
      prazo: eventos.prazo,
    })
    .from(eventos)
    .where(
      and(
        isNull(eventos.excluido_em),
        isNotNull(eventos.prazo),
        gt(eventos.prazo, hoje),
        lt(eventos.prazo, limite7d),
        sql`${eventos.status} != 'fechado'`,
      ),
    )
    .orderBy(eventos.prazo)
    .limit(10);

  const proximos = (eventosVencendo as EventoVencendoRow[]).map((e) => {
    const diff = diasEntre(hoje, e.prazo!);
    return {
      id: e.id,
      codigo: e.codigo,
      tipo: e.tipo,
      descricao: e.descricao ?? '',
      prazo: e.prazo!,
      diasRestantes: diff,
    };
  });

  /* ---------- PNEUS ---------- */

  const todosPneus = await db
    .select({
      id: pneus.id,
      sulco_atual: pneus.sulco_atual,
      dot: pneus.dot,
    })
    .from(pneus)
    .where(isNull(pneus.excluido_em));

  let sulcoCritico = 0;
  let sulcoAtencao = 0;
  let dotVencido = 0;
  let dotAtencao = 0;

  for (const p of todosPneus) {
    const s = p.sulco_atual != null ? Number(p.sulco_atual) : null;
    if (s != null) {
      if (s < SULCO_CRITICO_MM) sulcoCritico++;
      else if (s < SULCO_ATENCAO_MM) sulcoAtencao++;
    }

    const dotDate = parseDOT(p.dot);
    if (dotDate) {
      const anos = anosDesde(dotDate);
      if (anos >= DOT_VENCIDO_ANOS) dotVencido++;
      else if (anos >= DOT_ATENCAO_ANOS) dotAtencao++;
    }
  }

  /* ---------- LIXEIRA (30+ dias) ---------- */

  const limiteLixeira = daquiXDiasISO(-LIXEIRA_ANTIGA_DIAS);

  const [lixeiraAtivos, lixeiraSub, lixeiraPneus, lixeiraEventos] =
    await Promise.all([
      db
        .select({ n: sql<number>`count(*)` })
        .from(ativos)
        .where(
          and(
            isNotNull(ativos.excluido_em),
            lt(ativos.excluido_em, limiteLixeira),
          ),
        ),
      db
        .select({ n: sql<number>`count(*)` })
        .from(subAtivos)
        .where(
          and(
            isNotNull(subAtivos.excluido_em),
            lt(subAtivos.excluido_em, limiteLixeira),
          ),
        ),
      db
        .select({ n: sql<number>`count(*)` })
        .from(pneus)
        .where(
          and(
            isNotNull(pneus.excluido_em),
            lt(pneus.excluido_em, limiteLixeira),
          ),
        ),
      db
        .select({ n: sql<number>`count(*)` })
        .from(eventos)
        .where(
          and(
            isNotNull(eventos.excluido_em),
            lt(eventos.excluido_em, limiteLixeira),
          ),
        ),
    ]);

  const lixeiraAntigos30d =
    Number(lixeiraAtivos[0]?.n ?? 0) +
    Number(lixeiraSub[0]?.n ?? 0) +
    Number(lixeiraPneus[0]?.n ?? 0) +
    Number(lixeiraEventos[0]?.n ?? 0);

  /* ---------- ATIVOS ---------- */

  const ativosBloqueados = await db
    .select({ n: sql<number>`count(*)` })
    .from(ativos)
    .where(and(isNull(ativos.excluido_em), eq(ativos.disponivel, false)));

  const ativosComPendencias = await db
    .select({ n: sql<number>`count(*)` })
    .from(ativos)
    .where(
      and(
        isNull(ativos.excluido_em),
        sql`CAST(${ativos.pendencias_abertas} AS INTEGER) > 0`,
      ),
    );

  const ativosSemChecklist = await db
    .select({ n: sql<number>`count(*)` })
    .from(ativos)
    .where(
      and(
        isNull(ativos.excluido_em),
        sql`(${ativos.link_checklist} IS NULL OR ${ativos.link_checklist} = '')`,
      ),
    );

  /* ---------- SUB-ATIVOS SEM CLASSE ---------- */

  const subSemClasse = await db
    .select({ n: sql<number>`count(*)` })
    .from(subAtivos)
    .where(
      and(
        isNull(subAtivos.excluido_em),
        sql`(${subAtivos.classe} IS NULL OR ${subAtivos.classe} = 'ND')`,
      ),
    );

  return c.json({
    eventos: {
      vencidos: Number(eventosVencidos[0]?.n ?? 0),
      vencendo7d: proximos.length,
      proximos,
    },
    pneus: {
      sulcoCritico,
      sulcoAtencao,
      dotVencido,
      dotAtencao,
    },
    lixeira: {
      antigos30d: lixeiraAntigos30d,
    },
    ativos: {
      bloqueados: Number(ativosBloqueados[0]?.n ?? 0),
      comPendencias: Number(ativosComPendencias[0]?.n ?? 0),
      semChecklist: Number(ativosSemChecklist[0]?.n ?? 0),
    },
    subAtivos: {
      semClasse: Number(subSemClasse[0]?.n ?? 0),
    },
  });
});