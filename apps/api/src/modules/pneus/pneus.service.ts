import { and, eq, sql, isNull, isNotNull, like, desc, gte, lte } from 'drizzle-orm';
import { db } from '@force/db/client';
import { pneus, ativos } from '@force/db/schema';
import { juntarPosicao } from '@force/shared';
import type { PneuCreate, PneuUpdate } from '@force/shared';
import { conflito, notFound, badRequest } from '../../shared/errors.js';

/* ============================================================
   GERAÇÃO DE CÓDIGO
   ============================================================ */

export function proximoCodigo(): string {
  const ultimo = db
    .select({ codigo: pneus.codigo })
    .from(pneus)
    .where(like(pneus.codigo, 'P%'))
    .orderBy(desc(pneus.codigo))
    .get();

  let numero = 1;
  if (ultimo?.codigo) {
    const match = ultimo.codigo.match(/^P(\d+)$/i);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n)) numero = n + 1;
    }
  }

  return `P${String(numero).padStart(4, '0')}`;
}

/* ============================================================
   LEITURA
   ============================================================ */

export type FiltrosPneu = {
  ativo?: string;
  eixo?: string;
  lado?: string;
  dotMin?: number;
  dotMax?: number;
  sulcoMin?: number;
  sulcoMax?: number;
  situacao?: 'instalados' | 'estoque';
  incluirExcluidos?: boolean;
  /** Só itens da lixeira (ignora `incluirExcluidos`). */
  somenteExcluidos?: boolean;
  page?: number;
  pageSize?: number;
};

export function listar(q: FiltrosPneu) {
  const page = Math.max(1, q.page ?? 1);
  const pageSize = Math.min(Math.max(1, q.pageSize ?? 20), 500);
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (q.somenteExcluidos) conditions.push(isNotNull(pneus.excluido_em));
  else if (!q.incluirExcluidos) conditions.push(isNull(pneus.excluido_em));
  if (q.eixo) conditions.push(eq(pneus.eixo, q.eixo));
  if (q.lado) conditions.push(eq(pneus.lado, q.lado));

  // Situação
  if (q.situacao === 'estoque') {
    conditions.push(isNull(pneus.ativo_pai_id));
  } else if (q.situacao === 'instalados') {
    conditions.push(isNotNull(pneus.ativo_pai_id));
  }

  // DOT numérico (só funciona se a string tiver um número)
  if (q.dotMin !== undefined) {
    conditions.push(
      sql`CAST(${pneus.dot} AS REAL) >= ${q.dotMin} AND ${pneus.dot} IS NOT NULL AND ${pneus.dot} != ''`,
    );
  }
  if (q.dotMax !== undefined) {
    conditions.push(
      sql`CAST(${pneus.dot} AS REAL) <= ${q.dotMax} AND ${pneus.dot} IS NOT NULL AND ${pneus.dot} != ''`,
    );
  }

  // Sulco numérico
  if (q.sulcoMin !== undefined) {
    conditions.push(
      sql`CAST(${pneus.sulco_atual} AS REAL) >= ${q.sulcoMin} AND ${pneus.sulco_atual} IS NOT NULL AND ${pneus.sulco_atual} != ''`,
    );
  }
  if (q.sulcoMax !== undefined) {
    conditions.push(
      sql`CAST(${pneus.sulco_atual} AS REAL) <= ${q.sulcoMax} AND ${pneus.sulco_atual} IS NOT NULL AND ${pneus.sulco_atual} != ''`,
    );
  }

  // Ativo pai (por código)
  if (q.ativo) {
    const pai = db
      .select({ id: ativos.id })
      .from(ativos)
      .where(and(eq(ativos.codigo, q.ativo), isNull(ativos.excluido_em)))
      .get();
    if (!pai) return { items: [], total: 0, page, pageSize };
    conditions.push(eq(pneus.ativo_pai_id, pai.id));
  }

  const where = conditions.length ? and(...conditions) : undefined;

  const items = db
    .select({
      id: pneus.id,
      codigo: pneus.codigo,
      ativo_pai_id: pneus.ativo_pai_id,
      ativo_pai_codigo: ativos.codigo,
      eixo: pneus.eixo,
      lado: pneus.lado,
      posicao: pneus.posicao,
      marca: pneus.marca,
      medida: pneus.medida,
      dot: pneus.dot,
      sulco_atual: pneus.sulco_atual,
      data_instalacao: pneus.data_instalacao,
      km_instalacao: pneus.km_instalacao,
      observacoes: pneus.observacoes,
      excluido_em: pneus.excluido_em,
    })
    .from(pneus)
    .leftJoin(ativos, eq(ativos.id, pneus.ativo_pai_id))
    .where(where)
    .orderBy(pneus.codigo)
    .limit(pageSize)
    .offset(offset)
    .all();

  const total =
    db
      .select({ n: sql<number>`count(*)` })
      .from(pneus)
      .where(where)
      .get()?.n ?? 0;

  return { items, total, page, pageSize };
}

export function buscarPorCodigo(codigo: string, incluirExcluido = false) {
  const conditions = [eq(pneus.codigo, codigo)];
  if (!incluirExcluido) conditions.push(isNull(pneus.excluido_em));

  return (
    db
      .select({
        id: pneus.id,
        codigo: pneus.codigo,
        ativo_pai_id: pneus.ativo_pai_id,
        ativo_pai_codigo: ativos.codigo,
        eixo: pneus.eixo,
        lado: pneus.lado,
        posicao: pneus.posicao,
        marca: pneus.marca,
        medida: pneus.medida,
        dot: pneus.dot,
        sulco_atual: pneus.sulco_atual,
        data_instalacao: pneus.data_instalacao,
        km_instalacao: pneus.km_instalacao,
        observacoes: pneus.observacoes,
        excluido_em: pneus.excluido_em,
      })
      .from(pneus)
      .leftJoin(ativos, eq(ativos.id, pneus.ativo_pai_id))
      .where(and(...conditions))
      .get() ?? null
  );
}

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

  const marcasList = db
    .selectDistinct({ v: pneus.marca })
    .from(pneus)
    .where(and(isNull(pneus.excluido_em), isNotNull(pneus.marca)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const medidasList = db
    .selectDistinct({ v: pneus.medida })
    .from(pneus)
    .where(and(isNull(pneus.excluido_em), isNotNull(pneus.medida)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const eixosList = db
    .selectDistinct({ v: pneus.eixo })
    .from(pneus)
    .where(and(isNull(pneus.excluido_em), isNotNull(pneus.eixo)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  const ladosList = db
    .selectDistinct({ v: pneus.lado })
    .from(pneus)
    .where(and(isNull(pneus.excluido_em), isNotNull(pneus.lado)))
    .all()
    .map((r) => r.v)
    .filter(notEmpty)
    .sort();

  return {
    ativos: listaAtivos,
    marcas: marcasList,
    medidas: medidasList,
    eixos: eixosList,
    lados: ladosList,
  };
}

/* ============================================================
   ESCRITA
   ============================================================ */

export function criar(dados: PneuCreate) {
  let ativoPaiId: number | null = null;

  if (dados.ativo_pai && dados.ativo_pai.trim() !== '') {
    const pai = db
      .select({ id: ativos.id })
      .from(ativos)
      .where(and(eq(ativos.codigo, dados.ativo_pai), isNull(ativos.excluido_em)))
      .get();
    if (!pai) {
      throw badRequest(`Ativo pai "${dados.ativo_pai}" não existe ou está na lixeira`);
    }
    ativoPaiId = pai.id;
  }

  const codigo = proximoCodigo();
  const posicao = juntarPosicao(dados.eixo, dados.lado);

  return db
    .insert(pneus)
    .values({
      codigo,
      ativo_pai_id: ativoPaiId,
      eixo: dados.eixo,
      lado: dados.lado ?? null,
      posicao,
      marca: dados.marca ?? null,
      medida: dados.medida ?? null,
      dot: dados.dot ?? null,
      sulco_atual: dados.sulco_atual ?? null,
      data_instalacao: dados.data_instalacao ?? null,
      km_instalacao: dados.km_instalacao ?? null,
      observacoes: dados.observacoes ?? null,
    })
    .returning()
    .get();
}

export function atualizar(codigo: string, dados: PneuUpdate) {
  const existente = db
    .select({
      id: pneus.id,
      excluido_em: pneus.excluido_em,
      eixo: pneus.eixo,
      lado: pneus.lado,
    })
    .from(pneus)
    .where(eq(pneus.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Pneu "${codigo}" não encontrado`);
  if (existente.excluido_em) throw conflito(`Pneu "${codigo}" está na lixeira`);

  let ativoPaiId: number | null | undefined = undefined;
  if (dados.ativo_pai !== undefined) {
    if (!dados.ativo_pai || dados.ativo_pai.trim() === '') {
      ativoPaiId = null;
    } else {
      const pai = db
        .select({ id: ativos.id })
        .from(ativos)
        .where(and(eq(ativos.codigo, dados.ativo_pai), isNull(ativos.excluido_em)))
        .get();
      if (!pai) throw badRequest(`Ativo pai "${dados.ativo_pai}" não existe`);
      ativoPaiId = pai.id;
    }
  }

  const novoEixo = dados.eixo ?? existente.eixo;
  const novoLado = dados.lado ?? existente.lado;
  const novaPosicao = juntarPosicao(novoEixo, novoLado);

  const { ativo_pai, ...rest } = dados;

  return db
    .update(pneus)
    .set({
      ...rest,
      posicao: novaPosicao,
      ...(ativoPaiId !== undefined ? { ativo_pai_id: ativoPaiId } : {}),
    })
    .where(eq(pneus.id, existente.id))
    .returning()
    .get();
}

export function excluirSoft(codigo: string) {
  const existente = db
    .select({ id: pneus.id, excluido_em: pneus.excluido_em })
    .from(pneus)
    .where(eq(pneus.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Pneu "${codigo}" não encontrado`);
  if (existente.excluido_em) throw conflito(`Pneu "${codigo}" já está na lixeira`);

  return db
    .update(pneus)
    .set({ excluido_em: sql`(datetime('now'))` as any })
    .where(eq(pneus.id, existente.id))
    .returning()
    .get();
}

export function restaurar(codigo: string) {
  const existente = db
    .select({ id: pneus.id, excluido_em: pneus.excluido_em })
    .from(pneus)
    .where(eq(pneus.codigo, codigo))
    .get();

  if (!existente) throw notFound(`Pneu "${codigo}" não encontrado`);
  if (!existente.excluido_em) throw conflito(`Pneu "${codigo}" já está ativo`);

  return db
    .update(pneus)
    .set({ excluido_em: null })
    .where(eq(pneus.id, existente.id))
    .returning()
    .get();
}