// packages/db/src/schema.ts
import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/* ---------- CONTRATOS ---------- */
export const contratos = sqliteTable('contratos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sigla: text('sigla').notNull().unique(),
  nome: text('nome').notNull(),
});

/* ---------- ATIVOS ---------- */
export const ativos = sqliteTable('ativos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  codigo: text('codigo').notNull().unique(),
  placa: text('placa'),
  contrato: text('contrato'),
  chassi: text('chassi'),
  tipo: text('tipo'),
  marca: text('marca'),
  modelo: text('modelo'),
  ano: integer('ano'),
  titular: text('titular'),
  status: text('status'),
  tipo_posse: text('tipo_posse', { enum: ['proprio', 'terceirizado'] }),
  classe: text('classe', { enum: ['A','B','C','D','ND'] }).default('ND'),
  classe_calculada: text('classe_calculada', { enum: ['A','B','C','D','ND'] }),
  pendencias_abertas: text('pendencias_abertas'),
  link_checklist: text('link_checklist'),
  disponivel: integer('disponivel', { mode: 'boolean' }).notNull().default(true),
  excluido_em: text('excluido_em'),
  criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
  atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxContrato: index('idx_ativos_contrato').on(t.contrato),
  idxClasse: index('idx_ativos_classe').on(t.classe),
  idxTipoPosse: index('idx_ativos_tipo_posse').on(t.tipo_posse),
  idxExcluido: index('idx_ativos_excluido').on(t.excluido_em),
}));

/* ---------- SUB-ATIVOS ---------- */
export const subAtivos = sqliteTable('sub_ativos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  codigo: text('codigo').notNull().unique(),
  ativo_pai_id: integer('ativo_pai_id')
    .notNull()
    .references(() => ativos.id, { onDelete: 'cascade' }),
  tipo: text('tipo'),
  numero_serie: text('numero_serie'),
  marca: text('marca'),
  modelo: text('modelo'),
  status: text('status'),
  observacoes: text('observacoes'),
  classe: text('classe', { enum: ['A','B','C','D','ND'] }).default('ND'),
  classe_calculada: text('classe_calculada', { enum: ['A','B','C','D','ND'] }),
  disponivel: integer('disponivel', { mode: 'boolean' }).notNull().default(true),
  excluido_em: text('excluido_em'),
  criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
  atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxAtivoPai: index('idx_sub_ativos_pai').on(t.ativo_pai_id),
  idxExcluido: index('idx_sub_ativos_excluido').on(t.excluido_em),
}));

/* ---------- PNEUS ---------- */
export const pneus = sqliteTable('pneus', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  codigo: text('codigo').notNull().unique(),
  ativo_pai_id: integer('ativo_pai_id').references(() => ativos.id),
  eixo: text('eixo'),
  lado: text('lado'),
  posicao: text('posicao'),
  marca: text('marca'),
  medida: text('medida'),
  dot: text('dot'),
  sulco_atual: text('sulco_atual'),
  data_instalacao: text('data_instalacao'),
  km_instalacao: integer('km_instalacao'),
  observacoes: text('observacoes'),
  excluido_em: text('excluido_em'),
}, (t) => ({
  idxAtivoPai: index('idx_pneus_pai').on(t.ativo_pai_id),
  idxExcluido: index('idx_pneus_excluido').on(t.excluido_em),
  idxEixo: index('idx_pneus_eixo').on(t.eixo),
  idxLado: index('idx_pneus_lado').on(t.lado),
}));

/* ---------- EVENTOS ---------- */
export const eventos = sqliteTable('eventos', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  codigo: text('codigo').unique(),
  data_evento: text('data_evento').notNull(),
  ativo_id: integer('ativo_id').references(() => ativos.id, { onDelete: 'cascade' }),
  sub_ativo_id: integer('sub_ativo_id').references(() => subAtivos.id, { onDelete: 'cascade' }),
  tipo: text('tipo').notNull(),
  descricao: text('descricao').notNull(),
  diagnostico: text('diagnostico'),
  classe_momento: text('classe_momento', { enum: ['A','B','C','D'] }),
  recomendacao: text('recomendacao'),
  prazo: text('prazo'),
  responsavel: text('responsavel'),
  status: text('status'),
  validado_por: text('validado_por'),
  evidencia_link: text('evidencia_link'),
  observacoes: text('observacoes'),
  excluido_em: text('excluido_em'),
  criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
}, (t) => ({
  idxAtivo: index('idx_eventos_ativo').on(t.ativo_id),
  idxSubAtivo: index('idx_eventos_sub_ativo').on(t.sub_ativo_id),
  idxData: index('idx_eventos_data').on(t.data_evento),
  idxExcluido: index('idx_eventos_excluido').on(t.excluido_em),
}));