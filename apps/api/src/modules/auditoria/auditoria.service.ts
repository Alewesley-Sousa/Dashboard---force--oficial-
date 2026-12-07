import { and, desc, eq, gte, like, lte, or, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { auditoria } from '@force/db/schema';
import { log } from '../../shared/log.js';

export type EventoAuditoria = 'requisicao' | 'login' | 'login_falhou' | 'logout' | 'senha_alterada';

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

/** Grava um registro. Falha de auditoria é registrada no log, mas nunca derruba a requisição. */
export function registrarAuditoria(r: NovoRegistro) {
  try {
    db.insert(auditoria)
      .values({
        evento: r.evento,
        usuario_id: r.usuario_id ?? null,
        usuario_login: r.usuario_login ?? null,
        metodo: r.metodo ?? null,
        rota: r.rota ?? null,
        caminho: r.caminho?.slice(0, 300) ?? null,
        status: r.status ?? null,
        entidade: r.entidade ?? null,
        codigo: r.codigo?.slice(0, 120) ?? null,
        ip: r.ip ?? null,
        detalhes: r.detalhes ? JSON.stringify(r.detalhes) : null,
      })
      .run();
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

export function listarAuditoria(f: FiltroAuditoria) {
  const conds = [];
  if (f.usuario) conds.push(eq(auditoria.usuario_login, f.usuario.trim().toLowerCase()));
  if (f.evento) conds.push(eq(auditoria.evento, f.evento));
  if (f.de) conds.push(gte(auditoria.quando, `${f.de} 00:00:00`));
  if (f.ate) conds.push(lte(auditoria.quando, `${f.ate} 23:59:59`));
  if (f.busca) {
    const termo = `%${f.busca.trim().replace(/[%_]/g, '')}%`;
    conds.push(or(like(auditoria.detalhes, termo), like(auditoria.codigo, termo), like(auditoria.caminho, termo)));
  }
  const onde = conds.length ? and(...conds) : undefined;

  const total = db.select({ n: sql<number>`count(*)` }).from(auditoria).where(onde).get()?.n ?? 0;
  const linhas = db
    .select()
    .from(auditoria)
    .where(onde)
    .orderBy(desc(auditoria.id))
    .limit(f.porPagina)
    .offset((f.pagina - 1) * f.porPagina)
    .all();

  const itens: LinhaAuditoria[] = linhas.map((l) => {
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
  });

  return { itens, total, pagina: f.pagina, porPagina: f.porPagina };
}
