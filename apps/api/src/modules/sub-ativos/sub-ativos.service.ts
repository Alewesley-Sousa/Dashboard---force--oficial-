import { and, eq, sql, isNull, isNotNull, like, desc } from 'drizzle-orm';
import { db } from '@force/db/client';
import { subAtivos, ativos } from '@force/db/schema';
import type { SubAtivoCreate, SubAtivoUpdate } from '@force/shared';
import { conflito, notFound, badRequest } from '../../shared/errors.js';

/* ============================================================
   GERAÇÃO DE CÓDIGO
   ============================================================ */

export function proximoCodigo(): string {
  const ultimo = db
    .select({ codigo: subAtivos.codigo })
    .from(subAtivos)
    .where(like(subAtivos.codigo, 'SAP%'))
    .orderBy(desc(subAtivos.codigo))
    .get();

  let numero = 1;
  if (ultimo?.codigo) {
    const match = ultimo.codigo.match(/^SAP(\d+)$/i);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) numero = n + 1;
    }
  }

  return `SAP${String(numero).padStart(4, '0')}`;
}

/* ============================================================
   LEITURA
   ============================================================ */

export function listar(q: {
  ativo?: string;
  classe?: string;
  incluirExcluidos?: boolean;
  /** Só itens da lixeira (ignora `incluirExcluidos`). */
  somenteExcluidos?: boolean;
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, q.page ?? 1);
  const pageSize = Math.min(Math.max(1, q.pageSize ?? 20), 500);
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (q.somenteExcluidos) conditions.push(isNotNull(subAtivos.excluido_em));
  else if (!q.incluirExcluidos) conditions.push(isNull(subAtivos.excluido_em));

  if (q.ativo) {
    const pai = db
      .select({ id: ativos.id })
      .from(ativos)
      .where(and(eq(ativos.codigo, q.ativo), isNull(ativos.excluido_em)))
      .get();
    if (!pai) return { items: [], total: 0, page, pageSize };
    conditions.push(eq(subAtivos.ativo_pai_id, pai.id));
  }
  if (q.classe) conditions.push(eq(subAtivos.classe, q.classe as any));

  const where = conditions.length ? and(...conditions) : undefined;

  // Join com ativos para retornar o código do pai
  const items = db
    .select({
      id: subAtivos.id,
      codigo: subAtivos.codigo,
      ativo_pai_id: subAtivos.ativo_pai_id,
      ativo_pai_codigo: ativos.codigo,
      tipo: subAtivos.tipo,
      numero_serie: subAtivos.numero_serie,
      marca: subAtivos.marca,
      modelo: subAtivos.modelo,
      status: subAtivos.status,
      observacoes: subAtivos.observacoes,
      classe: subAtivos.classe,
      classe_calculada: subAtivos.classe_calculada,
      disponivel: subAtivos.disponivel,
      excluido_em: subAtivos.excluido_em,
      criado_em: subAtivos.criado_em,
      atualizado_em: subAtivos.atualizado_em,
    })
    .from(subAtivos)
    .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
    .where(where)
    .orderBy(subAtivos.codigo)
    .limit(pageSize)
    .offset(offset)
    .all();

  const total =
    db
      .select({ n: sql<number>`count(*)` })
      .from(subAtivos)
      .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
      .where(where)
      .get()?.n ?? 0;

  return { items, total, page, pageSize };
}

export function buscarPorCodigo(codigo: string, incluirExcluido = false) {
  const conditions = [eq(subAtivos.codigo, codigo)];
  if (!incluirExcluido) conditions.push(isNull(subAtivos.excluido_em));

  const item = db
    .select({
      id: subAtivos.id,
      codigo: subAtivos.codigo,
      ativo_pai_id: subAtivos.ativo_pai_id,
      ativo_pai_codigo: ativos.codigo,
      tipo: subAtivos.tipo,
      numero_serie: subAtivos.numero_serie,
      marca: subAtivos.marca,
      modelo: subAtivos.modelo,
      status: subAtivos.status,
      observacoes: subAtivos.observacoes,
      classe: subAtivos.classe,
      classe_calculada: subAtivos.classe_calculada,
      disponivel: subAtivos.disponivel,
      excluido_em: subAtivos.excluido_em,
      criado_em: subAtivos.criado_em,
      atualizado_em: subAtivos.atualizado_em,
    })
    .from(subAtivos)
    .innerJoin(ativos, eq(ativos.id, subAtivos.ativo_pai_id))
    .where(and(...conditions))
    .get();

  return item ?? null;
}

/**
 * Sugestões para o combobox:
 *  - ativos: lista de ativos (código + placa + contrato) para escolher o pai
 *  - tipos: tipos de sub-ativo já usados
 *  - marcas: marcas já usadas
 */
export function obterOpcoes() {
  const notEmpty = (v: string | null | undefined): v is string =>
    typeof v === 'string' && v.trim() !== '' && v !== '-';

  const listaAtivos = db
    .select({
      codigo: ativos.codigo,
      placa: ativos.placa,
      contrato: ativos.contrato,
      tipo: ativos.tipo,
    })
    .from(ativos)
    .where(isNull(ativos.excluido_em))
    .orderBy(ativos.codigo)
    .all();

  const tiposList = db
    .selectDistinct({ v: subAtivos.tipo })
    .from(subAtivos)
    .where(and(isNull(subAtivos.excluido_em), isNotNull(subAtivos.tipo)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const marcasList = db
    .selectDistinct({ v: subAtivos.marca })
    .from(subAtivos)
    .where(and(isNull(subAtivos.excluido_em), isNotNull(subAtivos.marca)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const modelosList = db
    .selectDistinct({ v: subAtivos.modelo })
    .from(subAtivos)
    .where(and(isNull(subAtivos.excluido_em), isNotNull(subAtivos.modelo)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  return {
    ativos: listaAtivos,
    tipos: tiposList,
    marcas: marcasList,
    modelos: modelosList,
  };
}

/* ============================================================
   ESCRITA
   ============================================================ */

export function criar(dados: SubAtivoCreate) {
  const pai = db
    .select({ id: ativos.id })
    .from(ativos)
    .where(and(eq(ativos.codigo, dados.ativo_pai), isNull(ativos.excluido_em)))
    .get();

  if (!pai) {
    throw badRequest(`Ativo pai "${dados.ativo_pai}" não existe ou está na lixeira`);
  }

  const codigo = proximoCodigo();

  return db
    .insert(subAtivos)
    .values({
      codigo,
      ativo_pai_id: pai.id,
      tipo: dados.tipo,
      numero_serie: dados.numero_serie ?? null,
      marca: dados.marca ?? null,
      modelo: dados.modelo ?? null,
      status: dados.status ?? null,
      observacoes: dados.observacoes ?? null,
      classe: dados.classe,
      disponivel: dados.disponivel,
    })
    .returning()
    .get();
}

export function atualizar(codigo: string, dados: SubAtivoUpdate) {
  const existente = db
    .select({ id: subAtivos.id, excluido_em: subAtivos.excluido_em })
    .from(subAtivos)
    .where(eq(subAtivos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Sub-ativo "${codigo}" não encontrado`);
  if (existente.excluido_em) {
    throw conflito(`Sub-ativo "${codigo}" está na lixeira. Restaure antes de editar.`);
  }

  return db
    .update(subAtivos)
    .set({ ...dados, atualizado_em: sql`(datetime('now'))` as any })
    .where(eq(subAtivos.id, existente.id))
    .returning()
    .get();
}

export function excluirSoft(codigo: string) {
  const existente = db
    .select({ id: subAtivos.id, excluido_em: subAtivos.excluido_em })
    .from(subAtivos)
    .where(eq(subAtivos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Sub-ativo "${codigo}" não encontrado`);
  if (existente.excluido_em) throw conflito(`Sub-ativo "${codigo}" já está na lixeira`);

  return db
    .update(subAtivos)
    .set({
      excluido_em: sql`(datetime('now'))` as any,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(eq(subAtivos.id, existente.id))
    .returning()
    .get();
}

export function restaurar(codigo: string) {
  const existente = db
    .select({ id: subAtivos.id, excluido_em: subAtivos.excluido_em })
    .from(subAtivos)
    .where(eq(subAtivos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Sub-ativo "${codigo}" não encontrado`);
  if (!existente.excluido_em) throw conflito(`Sub-ativo "${codigo}" já está ativo`);

  return db
    .update(subAtivos)
    .set({
      excluido_em: null,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(eq(subAtivos.id, existente.id))
    .returning()
    .get();
}