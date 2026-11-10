import { and, eq, like, sql, isNull, isNotNull, desc } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, subAtivos, contratos } from '@force/db/schema';
import { derivarTipoPosse } from '@force/shared';
import type { AtivoCreate, AtivoUpdate } from '@force/shared';
import { conflito, notFound } from '../../shared/errors.js';

/* ============================================================
   GERAÇÃO DE CÓDIGO
   ============================================================ */

/**
 * Retorna o próximo código disponível para o tipo de posse.
 * - proprio      → VPxxxx
 * - terceirizado → VTxxxx
 *
 * Considera tanto ativos ativos quanto excluídos (para não colidir
 * com códigos que voltarão ao restaurar).
 */
export function proximoCodigo(tipo_posse: 'proprio' | 'terceirizado'): string {
  const prefixo = tipo_posse === 'proprio' ? 'VP' : 'VT';

  const ultimo = db
    .select({ codigo: ativos.codigo })
    .from(ativos)
    .where(like(ativos.codigo, `${prefixo}%`))
    .orderBy(desc(ativos.codigo))
    .get();

  let numero = 1;
  if (ultimo?.codigo) {
    const match = ultimo.codigo.match(/^VP(\d+)$|^VT(\d+)$/);
    if (match) {
      const n = Number(match[1] ?? match[2] ?? '0');
      if (Number.isFinite(n)) numero = n + 1;
    }
  }

  return `${prefixo}${String(numero).padStart(4, '0')}`;
}

/* ============================================================
   LEITURA
   ============================================================ */

export function listarAtivos(q: {
  contrato?: string;
  classe?: string;
  tipo_posse?: 'proprio' | 'terceirizado';
  busca?: string;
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
  if (q.contrato) conditions.push(eq(ativos.contrato, q.contrato));
  if (q.classe) conditions.push(eq(ativos.classe, q.classe as any));
  if (q.tipo_posse) conditions.push(eq(ativos.tipo_posse, q.tipo_posse));
  if (q.busca) conditions.push(like(ativos.codigo, `%${q.busca}%`));
  if (q.somenteExcluidos) conditions.push(isNotNull(ativos.excluido_em));
  else if (!q.incluirExcluidos) conditions.push(isNull(ativos.excluido_em));

  const where = conditions.length ? and(...conditions) : undefined;

  const items = db
    .select()
    .from(ativos)
    .where(where)
    .orderBy(ativos.codigo)
    .limit(pageSize)
    .offset(offset)
    .all();

  const total =
    db.select({ n: sql<number>`count(*)` }).from(ativos).where(where).get()?.n ?? 0;

  return { items, total, page, pageSize };
}

export function buscarAtivoPorCodigo(codigo: string, incluirExcluido = false) {
  const conditions = [eq(ativos.codigo, codigo)];
  if (!incluirExcluido) conditions.push(isNull(ativos.excluido_em));

  const ativo = db.select().from(ativos).where(and(...conditions)).get();
  if (!ativo) return null;

  const subs = db
    .select()
    .from(subAtivos)
    .where(and(eq(subAtivos.ativo_pai_id, ativo.id), isNull(subAtivos.excluido_em)))
    .all();

  return { ...ativo, subAtivos: subs };
}

export function contarPorContratoEClasse() {
  return db
    .select({
      contrato: ativos.contrato,
      classe: ativos.classe,
      total: sql<number>`count(*)`,
    })
    .from(ativos)
    .where(isNull(ativos.excluido_em))
    .groupBy(ativos.contrato, ativos.classe)
    .all();
}

export function obterOpcoes() {
  const notEmpty = (v: string | null | undefined): v is string =>
    typeof v === 'string' && v.trim() !== '' && v !== '-';

  const contratosList = db
    .selectDistinct({ v: ativos.contrato })
    .from(ativos)
    .where(and(isNull(ativos.excluido_em), isNotNull(ativos.contrato)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const tiposList = db
    .selectDistinct({ v: ativos.tipo })
    .from(ativos)
    .where(and(isNull(ativos.excluido_em), isNotNull(ativos.tipo)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const statusList = db
    .selectDistinct({ v: ativos.status })
    .from(ativos)
    .where(and(isNull(ativos.excluido_em), isNotNull(ativos.status)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  return { contratos: contratosList, tipos: tiposList, status: statusList };
}

/* ============================================================
   ESCRITA
   ============================================================ */

export function criarAtivo(dados: AtivoCreate) {
  const codigo = proximoCodigo(dados.tipo_posse);

  if (dados.contrato && dados.contrato !== '-') {
    db.insert(contratos)
      .values({ sigla: dados.contrato, nome: dados.contrato })
      .onConflictDoNothing({ target: contratos.sigla })
      .run();
  }

  return db
    .insert(ativos)
    .values({
      codigo,
      placa: dados.placa ?? null,
      contrato: dados.contrato,
      chassi: dados.chassi ?? null,
      tipo: dados.tipo,
      marca: dados.marca ?? null,
      modelo: dados.modelo ?? null,
      ano: dados.ano ?? null,
      titular: dados.titular ?? null,
      status: dados.status ?? null,
      tipo_posse: dados.tipo_posse,
      classe: dados.classe,
      pendencias_abertas: dados.pendencias_abertas ?? null,
      link_checklist: dados.link_checklist ?? null,
      disponivel: dados.disponivel,
    })
    .returning()
    .get();
}

export function atualizarAtivo(codigo: string, dados: AtivoUpdate) {
  const existente = db
    .select({ id: ativos.id, excluido_em: ativos.excluido_em })
    .from(ativos)
    .where(eq(ativos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Ativo "${codigo}" não encontrado`);
  if (existente.excluido_em) {
    throw conflito(`Ativo "${codigo}" está na lixeira. Restaure-o antes de editar.`);
  }

  if (dados.contrato && dados.contrato !== '-') {
    db.insert(contratos)
      .values({ sigla: dados.contrato, nome: dados.contrato })
      .onConflictDoNothing({ target: contratos.sigla })
      .run();
  }

  return db
    .update(ativos)
    .set({ ...dados, atualizado_em: sql`(datetime('now'))` as any })
    .where(eq(ativos.id, existente.id))
    .returning()
    .get();
}

export function excluirSoft(codigo: string) {
  const existente = db
    .select({ id: ativos.id, excluido_em: ativos.excluido_em })
    .from(ativos)
    .where(eq(ativos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Ativo "${codigo}" não encontrado`);
  if (existente.excluido_em) throw conflito(`Ativo "${codigo}" já está na lixeira`);

  const row = db
    .update(ativos)
    .set({
      excluido_em: sql`(datetime('now'))` as any,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(eq(ativos.id, existente.id))
    .returning()
    .get();

  const subsExcluidos = db
    .update(subAtivos)
    .set({
      excluido_em: sql`(datetime('now'))` as any,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(and(eq(subAtivos.ativo_pai_id, existente.id), isNull(subAtivos.excluido_em)))
    .returning({ id: subAtivos.id })
    .all();

  return { ativo: row, subAtivosExcluidos: subsExcluidos.length };
}

export function restaurarAtivo(codigo: string) {
  const existente = db
    .select({ id: ativos.id, excluido_em: ativos.excluido_em })
    .from(ativos)
    .where(eq(ativos.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Ativo "${codigo}" não encontrado`);
  if (!existente.excluido_em) throw conflito(`Ativo "${codigo}" já está ativo`);

  const restaurado = db
    .update(ativos)
    .set({
      excluido_em: null,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(eq(ativos.id, existente.id))
    .returning()
    .get();

  db
    .update(subAtivos)
    .set({
      excluido_em: null,
      atualizado_em: sql`(datetime('now'))` as any,
    })
    .where(
      and(
        eq(subAtivos.ativo_pai_id, existente.id),
        eq(subAtivos.excluido_em, existente.excluido_em),
      ),
    )
    .run();

  return restaurado;
}

/* ============================================================
   UTIL: derivar tipo_posse (para compatibilidade com imports)
   ============================================================ */

export { derivarTipoPosse };