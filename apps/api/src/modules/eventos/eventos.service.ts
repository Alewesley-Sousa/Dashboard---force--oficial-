import { and, eq, isNull, isNotNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { eventos, ativos, subAtivos } from '@force/db/schema';
import type { EventoCreate, EventoUpdate } from '@force/shared';
import { conflito, notFound, badRequest } from '../../shared/errors.js';
import { agoraSql } from '../../shared/agora-sql.js';

/* ---------- LEITURA ---------- */

type EventoRow = typeof eventos.$inferSelect;

/** Acrescenta os códigos do ativo/sub-ativo alvo (a tela exibe o código, não o id). */
export function comCodigos<T extends EventoRow>(rows: T[]) {
  const codAtivos = new Map(db.select({ id: ativos.id, codigo: ativos.codigo }).from(ativos).all().map((a) => [a.id, a.codigo]));
  const codSubs = new Map(db.select({ id: subAtivos.id, codigo: subAtivos.codigo }).from(subAtivos).all().map((s) => [s.id, s.codigo]));
  return rows.map((e) => ({
    ...e,
    ativo_codigo: e.ativo_id != null ? (codAtivos.get(e.ativo_id) ?? null) : null,
    sub_ativo_codigo: e.sub_ativo_id != null ? (codSubs.get(e.sub_ativo_id) ?? null) : null,
  }));
}

export function listar(q: {
  ativo?: string;
  sub_ativo?: string;
  incluirExcluidos?: boolean;
  /** Só itens da lixeira (ignora `incluirExcluidos`). */
  somenteExcluidos?: boolean;
}) {
  const conditions = [];
  if (q.somenteExcluidos) conditions.push(isNotNull(eventos.excluido_em));
  else if (!q.incluirExcluidos) conditions.push(isNull(eventos.excluido_em));

  if (q.ativo) {
    const a = db
      .select({ id: ativos.id })
      .from(ativos)
      .where(and(eq(ativos.codigo, q.ativo), isNull(ativos.excluido_em)))
      .get();
    if (!a) return { items: [], total: 0 };
    conditions.push(eq(eventos.ativo_id, a.id));
  }

  if (q.sub_ativo) {
    const s = db
      .select({ id: subAtivos.id })
      .from(subAtivos)
      .where(and(eq(subAtivos.codigo, q.sub_ativo), isNull(subAtivos.excluido_em)))
      .get();
    if (!s) return { items: [], total: 0 };
    conditions.push(eq(eventos.sub_ativo_id, s.id));
  }

  const where = conditions.length ? and(...conditions) : undefined;
  const items = comCodigos(db.select().from(eventos).where(where).all());
  return { items, total: items.length };
}

export function buscarPorIdOuCodigo(idOuCodigo: string, incluirExcluido = false) {
  const conditions = [];
  const num = Number(idOuCodigo);
  if (Number.isInteger(num) && num > 0) {
    conditions.push(eq(eventos.id, num));
  } else {
    conditions.push(eq(eventos.codigo, idOuCodigo));
  }
  if (!incluirExcluido) conditions.push(isNull(eventos.excluido_em));
  return db.select().from(eventos).where(and(...conditions)).get() ?? null;
}

/* ---------- ESCRITA ---------- */

export function criar(dados: EventoCreate) {
  if (dados.codigo) {
    const existente = db
      .select({ id: eventos.id, excluido_em: eventos.excluido_em })
      .from(eventos)
      .where(eq(eventos.codigo, dados.codigo))
      .get();
    if (existente) {
      if (existente.excluido_em) {
        throw conflito(`Código "${dados.codigo}" existe na lixeira`);
      }
      throw conflito(`Código "${dados.codigo}" já existe.`);
    }
  }

  let ativoId: number | null = null;
  let subAtivoId: number | null = null;

  if (dados.ativo) {
    const a = db
      .select({ id: ativos.id })
      .from(ativos)
      .where(and(eq(ativos.codigo, dados.ativo), isNull(ativos.excluido_em)))
      .get();
    if (!a) throw badRequest(`Ativo "${dados.ativo}" não existe ou está na lixeira`);
    ativoId = a.id;
  }

  if (dados.sub_ativo) {
    const s = db
      .select({ id: subAtivos.id })
      .from(subAtivos)
      .where(and(eq(subAtivos.codigo, dados.sub_ativo), isNull(subAtivos.excluido_em)))
      .get();
    if (!s) throw badRequest(`Sub-ativo "${dados.sub_ativo}" não existe ou está na lixeira`);
    subAtivoId = s.id;
  }

  return db
    .insert(eventos)
    .values({
      codigo: dados.codigo ?? null,
      data_evento: dados.data_evento,
      ativo_id: ativoId,
      sub_ativo_id: subAtivoId,
      tipo: dados.tipo,
      descricao: dados.descricao,
      diagnostico: dados.diagnostico ?? null,
      classe_momento: dados.classe_momento ?? null,
      recomendacao: dados.recomendacao ?? null,
      prazo: dados.prazo ?? null,
      responsavel: dados.responsavel ?? null,
      status: dados.status ?? null,
      validado_por: dados.validado_por ?? null,
      evidencia_link: dados.evidencia_link ?? null,
      observacoes: dados.observacoes ?? null,
    })
    .returning()
    .get();
}

export function atualizar(idOuCodigo: string, dados: EventoUpdate) {
  const existente = buscarPorIdOuCodigo(idOuCodigo, true);
  if (!existente) throw notFound(`Evento "${idOuCodigo}" não encontrado`);
  if (existente.excluido_em) {
    throw conflito(`Evento "${idOuCodigo}" está na lixeira. Restaure antes de editar.`);
  }

  let ativoId: number | null | undefined = undefined;
  if (dados.ativo !== undefined) {
    if (!dados.ativo) {
      ativoId = null;
    } else {
      const a = db
        .select({ id: ativos.id })
        .from(ativos)
        .where(and(eq(ativos.codigo, dados.ativo), isNull(ativos.excluido_em)))
        .get();
      if (!a) throw badRequest(`Ativo "${dados.ativo}" não existe`);
      ativoId = a.id;
    }
  }

  let subAtivoId: number | null | undefined = undefined;
  if (dados.sub_ativo !== undefined) {
    if (!dados.sub_ativo) {
      subAtivoId = null;
    } else {
      const s = db
        .select({ id: subAtivos.id })
        .from(subAtivos)
        .where(and(eq(subAtivos.codigo, dados.sub_ativo), isNull(subAtivos.excluido_em)))
        .get();
      if (!s) throw badRequest(`Sub-ativo "${dados.sub_ativo}" não existe`);
      subAtivoId = s.id;
    }
  }

  const { ativo, sub_ativo, ...rest } = dados;

  return db
    .update(eventos)
    .set({
      ...rest,
      ...(ativoId !== undefined ? { ativo_id: ativoId } : {}),
      ...(subAtivoId !== undefined ? { sub_ativo_id: subAtivoId } : {}),
    })
    .where(eq(eventos.id, existente.id))
    .returning()
    .get();
}

export function excluirSoft(idOuCodigo: string) {
  const existente = buscarPorIdOuCodigo(idOuCodigo, true);
  if (!existente) throw notFound(`Evento "${idOuCodigo}" não encontrado`);
  if (existente.excluido_em) throw conflito(`Evento "${idOuCodigo}" já está na lixeira`);

  return db
    .update(eventos)
    .set({ excluido_em: agoraSql() })
    .where(eq(eventos.id, existente.id))
    .returning()
    .get();
}

export function restaurar(idOuCodigo: string) {
  const existente = buscarPorIdOuCodigo(idOuCodigo, true);
  if (!existente) throw notFound(`Evento "${idOuCodigo}" não encontrado`);
  if (!existente.excluido_em) throw conflito(`Evento "${idOuCodigo}" já está ativo`);

  return db
    .update(eventos)
    .set({ excluido_em: null })
    .where(eq(eventos.id, existente.id))
    .returning()
    .get();
}