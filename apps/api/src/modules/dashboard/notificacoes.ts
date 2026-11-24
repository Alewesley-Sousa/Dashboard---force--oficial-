// apps/api/src/modules/dashboard/notificacoes.ts
import { Hono } from 'hono';
import { and, isNull, isNotNull, eq, lt, sql } from 'drizzle-orm';
import { db } from '@force/db';
import { eventoEncerrado, idadeDotEmAnos, ENTIDADES } from '@force/shared';
import { ativos, eventos, pneus, subAtivos } from '@force/db/schema';
import { criarRelogio, paraISO } from '../../shared/relogio.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';
import { criarContexto, resumoParaNotificacoes } from '../alertas/alertas.service.js';
import { listar as listarBackups } from '../backup/backup.service.js';
import { contarAusentesPendentes } from '../sincronizacao/ausentes.js';
import { contarMudancasPendentes } from '../sincronizacao/rigidez.js';

/* Limites (sulco, DOT, prazos, lixeira) e fuso vêm das configurações
   (Configurações → Regras); os padrões ficam em @force/shared. */

export const notificacoesRouter = new Hono();

notificacoesRouter.get('/', (c) => {
  const config = obterConfig();
  const relogio = criarRelogio(config.fuso_horario);
  const hoje = relogio.hojeISO();

  /* ---------- EVENTOS (em aberto, com prazo) ---------- */

  const comPrazo = db
    .select({
      id: eventos.id,
      codigo: eventos.codigo,
      tipo: eventos.tipo,
      descricao: eventos.descricao,
      prazo: eventos.prazo,
      status: eventos.status,
    })
    .from(eventos)
    .where(and(isNull(eventos.excluido_em), isNotNull(eventos.prazo)))
    .all();

  let vencidos = 0;
  const proximos: Array<{
    id: number;
    codigo: string | null;
    tipo: string;
    descricao: string;
    prazo: string;
    diasRestantes: number;
  }> = [];

  for (const e of comPrazo) {
    if (eventoEncerrado(e.status)) continue;
    const prazo = paraISO(e.prazo);
    if (!prazo) continue;
    const dias = relogio.diasEntre(hoje, prazo);
    if (dias < 0) vencidos++;
    else if (dias > 0 && dias <= config.evento_vencendo_dias) {
      proximos.push({
        id: e.id,
        codigo: e.codigo,
        tipo: e.tipo,
        descricao: e.descricao ?? '',
        prazo,
        diasRestantes: dias,
      });
    }
  }
  proximos.sort((a, b) => a.diasRestantes - b.diasRestantes);

  /* ---------- PNEUS ---------- */

  const todosPneus = db
    .select({ sulco_atual: pneus.sulco_atual, dot: pneus.dot })
    .from(pneus)
    .where(isNull(pneus.excluido_em))
    .all();

  let sulcoCritico = 0;
  let sulcoAtencao = 0;
  let dotVencido = 0;
  let dotAtencao = 0;

  for (const p of todosPneus) {
    const s = p.sulco_atual != null ? Number(p.sulco_atual) : null;
    if (s != null && Number.isFinite(s)) {
      if (s < config.sulco_critico_mm) sulcoCritico++;
      else if (s < config.sulco_atencao_mm) sulcoAtencao++;
    }

    const anos = idadeDotEmAnos(p.dot);
    if (anos !== null) {
      if (anos >= config.dot_vencido_anos) dotVencido++;
      else if (anos >= config.dot_atencao_anos) dotAtencao++;
    }
  }

  /* ---------- LIXEIRA (antigos) ---------- */

  const limiteLixeira = relogio.daquiXDiasISO(-config.lixeira_antiga_dias);
  const n = (linha: { n: number } | undefined) => Number(linha?.n ?? 0);
  const lixeiraAntigos =
    n(db.select({ n: sql<number>`count(*)` }).from(ativos)
      .where(and(isNotNull(ativos.excluido_em), lt(ativos.excluido_em, limiteLixeira))).get()) +
    n(db.select({ n: sql<number>`count(*)` }).from(subAtivos)
      .where(and(isNotNull(subAtivos.excluido_em), lt(subAtivos.excluido_em, limiteLixeira))).get()) +
    n(db.select({ n: sql<number>`count(*)` }).from(pneus)
      .where(and(isNotNull(pneus.excluido_em), lt(pneus.excluido_em, limiteLixeira))).get()) +
    n(db.select({ n: sql<number>`count(*)` }).from(eventos)
      .where(and(isNotNull(eventos.excluido_em), lt(eventos.excluido_em, limiteLixeira))).get());

  /* ---------- ATIVOS ---------- */

  const contar = (cond: ReturnType<typeof sql>) =>
    Number(
      db
        .select({ n: sql<number>`count(*)` })
        .from(ativos)
        .where(and(isNull(ativos.excluido_em), cond))
        .get()?.n ?? 0,
    );

  const bloqueados = contar(eq(ativos.disponivel, false));
  const comPendencias = contar(sql`CAST(${ativos.pendencias_abertas} AS INTEGER) > 0`);
  const semChecklist = contar(sql`(${ativos.link_checklist} IS NULL OR ${ativos.link_checklist} = '')`);

  const subSemClasse = Number(
    db
      .select({ n: sql<number>`count(*)` })
      .from(subAtivos)
      .where(
        and(
          isNull(subAtivos.excluido_em),
          sql`(${subAtivos.classe} IS NULL OR ${subAtivos.classe} = 'ND')`,
        ),
      )
      .get()?.n ?? 0,
  );

  /* ---------- ALERTAS PERSONALIZADOS ---------- */

  const personalizados = resumoParaNotificacoes(criarContexto(config))
    .filter((x) => x.total > 0)
    .map(({ regra, total, amostra, mensagens }) => ({
      id: regra.id,
      nome: regra.nome,
      severidade: regra.severidade,
      entidade: regra.entidade,
      href: ENTIDADES[regra.entidade].href,
      plural: ENTIDADES[regra.entidade].plural,
      total,
      amostra,
      mensagens,
    }));

  /* ---------- BACKUP ---------- */

  const ultimoBackup = listarBackups()[0]?.criado_em ?? null;

  return c.json({
    config: {
      sulco_critico_mm: config.sulco_critico_mm,
      sulco_atencao_mm: config.sulco_atencao_mm,
      dot_atencao_anos: config.dot_atencao_anos,
      dot_vencido_anos: config.dot_vencido_anos,
      evento_vencendo_dias: config.evento_vencendo_dias,
      lixeira_antiga_dias: config.lixeira_antiga_dias,
    },
    eventos: {
      vencidos,
      vencendo: proximos.length,
      proximos: proximos.slice(0, 10),
    },
    pneus: { sulcoCritico, sulcoAtencao, dotVencido, dotAtencao },
    lixeira: { antigos: lixeiraAntigos },
    ativos: { bloqueados, comPendencias, semChecklist },
    subAtivos: { semClasse: subSemClasse },
    personalizados,
    sincronizacao: { ausentes: contarAusentesPendentes(), mudancas: contarMudancasPendentes() },
    backup: { ultimoEm: ultimoBackup, intervaloHoras: config.backup_intervalo_horas },
  });
});
