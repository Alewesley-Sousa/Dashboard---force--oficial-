import { createHash } from 'node:crypto';
import { and, asc, desc, eq, gt, gte, like, lt, lte, or, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { auditoria } from '@force/db/schema';
import { log } from '../../shared/log.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';

export const EVENTOS_AUDITORIA = [
  'requisicao',
  'login',
  'login_falhou',
  'logout',
  'senha_alterada',
  'acesso_negado',
  'exportacao',
  'limpeza',
] as const;
export type EventoAuditoria = (typeof EVENTOS_AUDITORIA)[number];

export type NovoRegistro = {
  evento: EventoAuditoria;
  usuario_id?: number | null;
  usuario_login?: string | null;
  metodo?: string | null;
  rota?: string | null;
  caminho?: string | null;
  status?: number | null;
  entidade?: string | null;
  codigo?: string | null;
  ip?: string | null;
  /** Dados extras em JSON. Nunca coloque senha, token ou conteúdo de planilha aqui. */
  detalhes?: { resumo: string } & Record<string, unknown>;
};

/** Quebras de linha e caracteres de controle poderiam forjar linhas falsas no log (log injection). */
function limpar(valor: string | null | undefined, max: number): string | null {
  if (valor === null || valor === undefined) return null;
  // eslint-disable-next-line no-control-regex
  return valor.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max);
}

/** Mesmo formato do `datetime('now')` do SQLite (UTC). */
function agoraUtc(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

type Conteudo = {
  quando: string;
  usuario_id: number | null;
  usuario_login: string | null;
  evento: string;
  metodo: string | null;
  rota: string | null;
  caminho: string | null;
  status: number | null;
  entidade: string | null;
  codigo: string | null;
  ip: string | null;
  detalhes: string | null;
};

/** Cada registro guarda o hash do anterior: apagar ou alterar um registro do meio quebra a corrente. */
function calcularHash(hashAnterior: string, c: Conteudo): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        hashAnterior, c.quando, c.usuario_id, c.usuario_login, c.evento, c.metodo, c.rota,
        c.caminho, c.status, c.entidade, c.codigo, c.ip, c.detalhes,
      ]),
    )
    .digest('hex');
}

/** Grava um registro. Falha de auditoria é registrada no log, mas nunca derruba a requisição. */
export function registrarAuditoria(r: NovoRegistro) {
  try {
    const detalhes = r.detalhes
      ? JSON.stringify({ ...r.detalhes, resumo: limpar(r.detalhes.resumo, 400) })
      : null;
    const conteudo: Conteudo = {
      quando: agoraUtc(),
      usuario_id: r.usuario_id ?? null,
      usuario_login: limpar(r.usuario_login, 64),
      evento: r.evento,
      metodo: limpar(r.metodo, 10),
      rota: limpar(r.rota, 200),
      caminho: limpar(r.caminho, 300),
      status: r.status ?? null,
      entidade: limpar(r.entidade, 60),
      codigo: limpar(r.codigo, 120),
      ip: limpar(r.ip, 64),
      detalhes,
    };
    // Síncrono (better-sqlite3): ler o último hash e gravar o próximo não é interrompido por outra requisição.
    db.transaction((tx) => {
      const ultimo = tx.select({ hash: auditoria.hash }).from(auditoria).orderBy(desc(auditoria.id)).limit(1).get();
      const anterior = ultimo?.hash ?? '';
      tx.insert(auditoria)
        .values({ ...conteudo, hash_anterior: anterior, hash: calcularHash(anterior, conteudo) })
        .run();
    });
  } catch (e) {
    log.erro('Falha ao gravar auditoria', e);
  }
}

export type FiltroAuditoria = {
  usuario?: string;
  evento?: string;
  busca?: string;
  de?: string;
  ate?: string;
  pagina: number;
  porPagina: number;
};

export type LinhaAuditoria = {
  id: number;
  quando: string;
  usuario_login: string | null;
  evento: string;
  resumo: string;
  status: number | null;
  entidade: string | null;
  codigo: string | null;
  ip: string | null;
};

function condicoes(f: Omit<FiltroAuditoria, 'pagina' | 'porPagina'>) {
  const conds = [];
  if (f.usuario) conds.push(eq(auditoria.usuario_login, f.usuario.trim().toLowerCase()));
  if (f.evento) conds.push(eq(auditoria.evento, f.evento));
  if (f.de) conds.push(gte(auditoria.quando, `${f.de} 00:00:00`));
  if (f.ate) conds.push(lte(auditoria.quando, `${f.ate} 23:59:59`));
  if (f.busca) {
    const termo = `%${f.busca.trim().replace(/[%_]/g, '')}%`;
    conds.push(or(like(auditoria.detalhes, termo), like(auditoria.codigo, termo), like(auditoria.caminho, termo)));
  }
  return conds.length ? and(...conds) : undefined;
}

type Linha = typeof auditoria.$inferSelect;

function paraItem(l: Linha): LinhaAuditoria {
  let resumo = `${l.metodo ?? ''} ${l.caminho ?? ''}`.trim();
  try {
    const d = l.detalhes ? (JSON.parse(l.detalhes) as { resumo?: string }) : null;
    if (d?.resumo) resumo = d.resumo;
  } catch {
    /* detalhes ilegíveis: fica o texto básico */
  }
  return {
    id: l.id,
    quando: l.quando,
    usuario_login: l.usuario_login,
    evento: l.evento,
    resumo,
    status: l.status,
    entidade: l.entidade,
    codigo: l.codigo,
    ip: l.ip,
  };
}

export function listarAuditoria(f: FiltroAuditoria) {
  const onde = condicoes(f);

  const total = db.select({ n: sql<number>`count(*)` }).from(auditoria).where(onde).get()?.n ?? 0;
  const linhas = db
    .select()
    .from(auditoria)
    .where(onde)
    .orderBy(desc(auditoria.id))
    .limit(f.porPagina)
    .offset((f.pagina - 1) * f.porPagina)
    .all();

  const itens = linhas.map(paraItem);

  return { itens, total, pagina: f.pagina, porPagina: f.porPagina };
}

/* ---------- Exportação ---------- */

const LIMITE_EXPORTACAO = 50_000;

/** Evita que o Excel execute como fórmula um texto que começa com = + - @. */
function celula(v: unknown): string {
  let t = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
}

export function exportarAuditoriaCsv(f: Omit<FiltroAuditoria, 'pagina' | 'porPagina'>): { csv: string; linhas: number } {
  const linhas = db
    .select()
    .from(auditoria)
    .where(condicoes(f))
    .orderBy(desc(auditoria.id))
    .limit(LIMITE_EXPORTACAO)
    .all()
    .map(paraItem);
  const cab = ['id', 'quando_utc', 'usuario', 'evento', 'resumo', 'status', 'entidade', 'codigo', 'ip'];
  const corpo = linhas.map((l) =>
    [l.id, l.quando, l.usuario_login, l.evento, l.resumo, l.status, l.entidade, l.codigo, l.ip].map(celula).join(';'),
  );
  // BOM para o Excel abrir os acentos corretamente.
  return { csv: '\uFEFF' + [cab.join(';'), ...corpo].join('\r\n'), linhas: linhas.length };
}

/* ---------- Integridade ---------- */

export type ResultadoIntegridade = {
  ok: boolean;
  verificados: number;
  /** Id do primeiro registro adulterado ou depois de um registro removido. */
  quebra_em: number | null;
  motivo: string | null;
  mais_antigo: string | null;
  total: number;
  retencao_dias: number;
};

/**
 * Confere a corrente de hashes. Registros antigos (anteriores ao recurso) e os apagados pela
 * retenção ficam de fora: a verificação começa no primeiro registro com hash que ainda existe.
 * Não detecta apagar os registros mais recentes (o fim da corrente) sem uma cópia externa.
 */
export function verificarIntegridade(): ResultadoIntegridade {
  const total = db.select({ n: sql<number>`count(*)` }).from(auditoria).get()?.n ?? 0;
  const mais_antigo = db.select({ q: auditoria.quando }).from(auditoria).orderBy(asc(auditoria.id)).limit(1).get()?.q ?? null;
  const base = { total, mais_antigo, retencao_dias: obterConfig().auditoria_retencao_dias };

  let cursor = 0;
  let anterior: string | null = null;
  let iniciou = false;
  let verificados = 0;

  for (;;) {
    const lote = db.select().from(auditoria).where(gt(auditoria.id, cursor)).orderBy(asc(auditoria.id)).limit(1000).all();
    if (lote.length === 0) break;
    for (const l of lote) {
      cursor = l.id;
      if (!l.hash) {
        if (iniciou) return { ...base, ok: false, verificados, quebra_em: l.id, motivo: 'Registro sem assinatura no meio da corrente' };
        continue;
      }
      const esperado = calcularHash(l.hash_anterior ?? '', l);
      if (esperado !== l.hash) {
        return { ...base, ok: false, verificados, quebra_em: l.id, motivo: 'O conteúdo do registro foi alterado' };
      }
      if (iniciou && l.hash_anterior !== anterior) {
        return { ...base, ok: false, verificados, quebra_em: l.id, motivo: 'Há registros removidos antes deste' };
      }
      iniciou = true;
      anterior = l.hash;
      verificados++;
    }
  }
  return { ...base, ok: true, verificados, quebra_em: null, motivo: null };
}

/* ---------- Retenção ---------- */

/** Apaga o que passou do prazo definido em Configurações (0 = nunca apagar) e registra a limpeza. */
export function aplicarRetencaoAuditoria(): number {
  const dias = obterConfig().auditoria_retencao_dias;
  if (dias <= 0) return 0;
  const corte = new Date(Date.now() - dias * 86_400_000).toISOString().slice(0, 19).replace('T', ' ');
  const { changes } = db.delete(auditoria).where(lt(auditoria.quando, corte)).run();
  if (changes > 0) {
    log.info(`Auditoria: ${changes} registro(s) anteriores a ${corte} removidos (retenção de ${dias} dias)`);
    registrarAuditoria({
      evento: 'limpeza',
      usuario_login: 'sistema',
      detalhes: { resumo: `Removeu ${changes} registro(s) de auditoria com mais de ${dias} dias` },
    });
  }
  return changes;
}

const SEIS_HORAS = 6 * 60 * 60 * 1000;

export function iniciarAgendadorAuditoria() {
  const rodar = () => {
    try {
      aplicarRetencaoAuditoria();
    } catch (e) {
      log.erro('Falha ao aplicar a retenção da auditoria', e);
    }
  };
  setTimeout(rodar, 30_000).unref();
  setInterval(rodar, SEIS_HORAS).unref();
}
