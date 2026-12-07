/**
 * Sincronização com a planilha do Google: baixa, importa (respeitando os campos
 * rígidos), detecta itens ausentes e registra o histórico. É usada pelo botão
 * "Sincronizar agora" e pelo agendador automático.
 */
import { desc, eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { sincronizacoes } from '@force/db/schema';
import { conflito } from '../../shared/errors.js';
import { baixarPlanilhaGoogle, statusGoogle, type StatusGoogle } from '../imports/google-sheets.js';
import { importarTudo, type ResumoImportTudo } from '../imports/imports-tudo.service.js';
import { extrairTodasAsAbas } from '../imports/leitor-planilha.js';
import { contarAusentesPendentes, registrarAusentes, type ResultadoAusentes } from './ausentes.js';
import { contarMudancasPendentes } from './rigidez.js';
import { log } from '../../shared/log.js';

export type RespostaSincronizacao = {
  origem: 'google';
  arquivo: string;
  bytes: number;
  resultado: ResumoImportTudo;
  ausentes: ResultadoAusentes;
  ausentes_pendentes: number;
  mudancas_pendentes: number;
};

let emAndamento = false;

export async function sincronizarGoogle(): Promise<RespostaSincronizacao> {
  if (emAndamento) throw conflito('Já existe uma sincronização em andamento.');
  emAndamento = true;

  const registro = db
    .insert(sincronizacoes)
    .values({ origem: 'google', iniciado_em: new Date().toISOString() })
    .returning({ id: sincronizacoes.id })
    .get();

  try {
    const { buffer, nome } = await baixarPlanilhaGoogle();
    const abas = extrairTodasAsAbas(buffer, nome);
    const resultado = importarTudo(buffer, nome, 'google');
    const ausentes = registrarAusentes(abas);
    const resposta: RespostaSincronizacao = {
      origem: 'google',
      arquivo: nome,
      bytes: buffer.length,
      resultado,
      ausentes,
      ausentes_pendentes: contarAusentesPendentes(),
      mudancas_pendentes: contarMudancasPendentes(),
    };
    db.update(sincronizacoes)
      .set({
        concluido_em: new Date().toISOString(),
        sucesso: true,
        resumo: JSON.stringify({
          arquivo: nome,
          ...resultado.resumo_geral,
          ausentes_pendentes: resposta.ausentes_pendentes,
          mudancas_pendentes: resposta.mudancas_pendentes,
        }),
      })
      .where(eq(sincronizacoes.id, registro.id))
      .run();
    return resposta;
  } catch (err) {
    db.update(sincronizacoes)
      .set({
        concluido_em: new Date().toISOString(),
        sucesso: false,
        erro: err instanceof Error ? err.message : String(err),
      })
      .where(eq(sincronizacoes.id, registro.id))
      .run();
    throw err;
  } finally {
    emAndamento = false;
  }
}

/* ---------- agendador (configurado por variável de ambiente) ---------- */

const INTERVALO_MINIMO_MIN = 5;

/** `GOOGLE_SYNC_INTERVALO_MINUTOS`: 0 ou ausente desliga; o mínimo aceito é 5. */
export function intervaloSyncMinutos(): number {
  const n = Number(process.env.GOOGLE_SYNC_INTERVALO_MINUTOS);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(INTERVALO_MINIMO_MIN, Math.floor(n));
}

export type UltimaSincronizacao = {
  iniciado_em: string;
  concluido_em: string | null;
  sucesso: boolean;
  erro: string | null;
  resumo: Record<string, unknown> | null;
};

function ultima(): UltimaSincronizacao | null {
  const l = db.select().from(sincronizacoes).orderBy(desc(sincronizacoes.id)).limit(1).get();
  if (!l) return null;
  let resumo: Record<string, unknown> | null = null;
  try {
    resumo = l.resumo ? JSON.parse(l.resumo) : null;
  } catch {
    /* resumo ilegível: ignora */
  }
  return { iniciado_em: l.iniciado_em, concluido_em: l.concluido_em, sucesso: l.sucesso, erro: l.erro, resumo };
}

export type StatusSincronizacao = {
  google: StatusGoogle;
  intervalo_minutos: number;
  em_andamento: boolean;
  ultima: UltimaSincronizacao | null;
  /** Estimativa da próxima execução automática (ISO), se o agendador estiver ligado. */
  proxima: string | null;
  ausentes_pendentes: number;
  mudancas_pendentes: number;
};

export function statusSincronizacao(): StatusSincronizacao {
  const google = statusGoogle();
  const intervalo = google.configurado ? intervaloSyncMinutos() : 0;
  const u = ultima();
  return {
    google,
    intervalo_minutos: intervalo,
    em_andamento: emAndamento,
    ultima: u,
    proxima:
      intervalo > 0
        ? new Date((u ? new Date(u.iniciado_em).getTime() : Date.now()) + intervalo * 60_000).toISOString()
        : null,
    ausentes_pendentes: contarAusentesPendentes(),
    mudancas_pendentes: contarMudancasPendentes(),
  };
}

export function iniciarAgendadorSincronizacao() {
  const intervalo = intervaloSyncMinutos();
  if (intervalo <= 0) {
    log.info('Sincronização automática desligada (defina GOOGLE_SYNC_INTERVALO_MINUTOS em apps/api/.env)');
    return;
  }
  if (!statusGoogle().configurado) {
    log.aviso('Sincronização automática não iniciada: integração com o Google não configurada');
    return;
  }

  const verificar = () => {
    if (emAndamento) return;
    const u = ultima();
    const vencida = !u || Date.now() - new Date(u.iniciado_em).getTime() >= intervalo * 60_000;
    if (!vencida) return;
    sincronizarGoogle()
      .then((r) =>
        log.info(
          `Sincronização automática concluída: ${r.resultado.resumo_geral.total_criados} criados, ` +
            `${r.resultado.resumo_geral.total_atualizados} atualizados, ` +
            `${r.ausentes_pendentes} ausentes, ${r.mudancas_pendentes} mudanças pendentes`,
        ),
      )
      .catch((err) => log.erro('Falha na sincronização automática', err instanceof Error ? err.message : err));
  };

  setTimeout(verificar, 15_000).unref();
  setInterval(verificar, 60_000).unref();
  log.info(`Sincronização automática com o Google a cada ${intervalo} min`);
}
