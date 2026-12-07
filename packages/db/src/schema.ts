/**
 * @module @force/db/schema
 *
 * Definição das tabelas do SQLite (Drizzle ORM).
 *
 * **Tabelas:**
 * - `contratos` — siglas e nomes dos contratos (SPS, BNB, DSEI/SESAI, etc.)
 * - `ativos` — veículos principais (VP/VT), com soft delete via `excluido_em`
 * - `sub_ativos` — itens vinculados a um ativo pai (rádios, equipamentos)
 *   com `ON DELETE CASCADE` no pai
 * - `pneus` — pneus com `eixo`/`lado` separados; `posicao` derivada;
 *   `ativo_pai_id` nullable (permite pneu em estoque)
 * - `eventos` — ocorrências em ativos **ou** sub-ativos (mutuamente
 *   exclusivos, regra garantida na aplicação, não no schema)
 * - `configuracoes` — regras ajustáveis pelo dono (chave → valor em JSON);
 *   chave ausente = vale o padrão de `@force/shared`
 * - `alertas_regras` — alertas personalizados montados na tela
 *   (condições em JSON, validadas por `@force/shared`)
 *
 * **Convenções:**
 * - Nomes de coluna em **snake_case** (espelham o SQL, não o TypeScript)
 * - Todas as tabelas têm `excluido_em` (soft delete) exceto `contratos`
 * - `disponivel` é `integer({ mode: 'boolean' })` — vira `0`/`1` no SQL,
 *   `true`/`false` no TypeScript
 * - Timestamps default usam `datetime('now')` do SQLite
 * - Índices declarados no segundo argumento do `sqliteTable`
 *
 * **⚠️ Não editar sem regenerar migration.** Toda mudança aqui exige
 * `pnpm --filter @force/db generate` e commit da migration em
 * `packages/db/migrations/`.
 *
 * **Tipos derivados (para uso no consumidor):**
 * ```ts
 * import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';
 * import { ativos } from '@force/db';
 *
 * type Ativo = InferSelectModel<typeof ativos>;
 * type NovoAtivo = InferInsertModel<typeof ativos>;
 * ```
 */

import { sqliteTable, text, integer, index, uniqueIndex } from 'drizzle-orm/sqlite-core';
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

/* ---------- CONFIGURAÇÕES ---------- */
export const configuracoes = sqliteTable('configuracoes', {
  chave: text('chave').primaryKey(),
  valor: text('valor').notNull(),
  atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
});

/* ---------- ALERTAS PERSONALIZADOS ---------- */
export const alertasRegras = sqliteTable('alertas_regras', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nome: text('nome').notNull(),
  entidade: text('entidade', { enum: ['pneu', 'ativo', 'sub_ativo', 'evento', 'contrato'] }).notNull(),
  severidade: text('severidade', { enum: ['info', 'atencao', 'critico'] }).notNull(),
  combinador: text('combinador', { enum: ['todas', 'qualquer'] }).notNull(),
  condicoes: text('condicoes').notNull(),
  mensagem: text('mensagem'),
  ativa: integer('ativa', { mode: 'boolean' }).notNull().default(true),
  criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
  atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
});

export const alertasBaixas = sqliteTable(
  'alertas_baixas',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    alerta_id: integer('alerta_id')
      .notNull()
      .references(() => alertasRegras.id, { onDelete: 'cascade' }),
    /** Identificação do item na entidade (ex.: código do ativo, id do pneu). */
    item: text('item').notNull(),
    tipo: text('tipo', { enum: ['adiado', 'tratado'] }).notNull(),
    /** Para 'adiado': até quando (YYYY-MM-DD). */
    ate: text('ate'),
    criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
  },
  (t) => ({
    unico: uniqueIndex('alertas_baixas_alerta_item_unico').on(t.alerta_id, t.item),
  }),
);


/* ---------- SINCRONIZAÇÃO COM PLANILHA EXTERNA ---------- */
export const sincronizacoes = sqliteTable('sincronizacoes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  origem: text('origem', { enum: ['google', 'manual'] }).notNull(),
  iniciado_em: text('iniciado_em').notNull(),
  concluido_em: text('concluido_em'),
  sucesso: integer('sucesso', { mode: 'boolean' }).notNull().default(false),
  /** Resumo da importação (JSON). */
  resumo: text('resumo'),
  erro: text('erro'),
});

/** Itens que existem no sistema mas não aparecem mais na planilha. O usuário decide. */
export const itensAusentes = sqliteTable(
  'itens_ausentes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    entidade: text('entidade', { enum: ['ativo', 'sub_ativo', 'pneu', 'evento'] }).notNull(),
    codigo: text('codigo').notNull(),
    /** 'pendente' aparece no alerta; 'mantido' = o usuário decidiu manter no sistema. */
    estado: text('estado', { enum: ['pendente', 'mantido'] }).notNull().default('pendente'),
    detectado_em: text('detectado_em').notNull().default(sql`(datetime('now'))`),
  },
  (t) => ({
    unico: uniqueIndex('itens_ausentes_entidade_codigo_unico').on(t.entidade, t.codigo),
  }),
);

/** Mudanças em campos "rígidos" que esperam a decisão do usuário (aceitar ou rejeitar). */
export const mudancasPendentes = sqliteTable(
  'mudancas_pendentes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    entidade: text('entidade', { enum: ['ativo', 'sub_ativo', 'pneu', 'evento'] }).notNull(),
    codigo: text('codigo').notNull(),
    campo: text('campo').notNull(),
    /** Valores em JSON (ex.: "ABC1D23", 2024, null). */
    valor_atual: text('valor_atual').notNull(),
    valor_novo: text('valor_novo').notNull(),
    origem: text('origem', { enum: ['google', 'manual'] }).notNull(),
    /** 'rejeitada' evita reabrir a mesma proposta enquanto a planilha repetir o mesmo valor. */
    estado: text('estado', { enum: ['pendente', 'rejeitada'] }).notNull().default('pendente'),
    criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
    atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
  },
  (t) => ({
    unico: uniqueIndex('mudancas_pendentes_entidade_codigo_campo_unico').on(t.entidade, t.codigo, t.campo),
  }),
);

/* ---------- Acesso: usuários, sessões e auditoria ---------- */

export const PERFIS = ['admin', 'editor', 'leitor'] as const;
export type Perfil = (typeof PERFIS)[number];

/** Quem usa o sistema. `login` é sempre minúsculo; a senha é guardada só como hash (scrypt). */
export const usuarios = sqliteTable('usuarios', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  login: text('login').notNull().unique(),
  nome: text('nome').notNull(),
  senha_hash: text('senha_hash').notNull(),
  perfil: text('perfil', { enum: PERFIS }).notNull().default('leitor'),
  ativo: integer('ativo', { mode: 'boolean' }).notNull().default(true),
  /** Verdadeiro após o administrador definir uma senha: o usuário troca no próximo acesso. */
  trocar_senha: integer('trocar_senha', { mode: 'boolean' }).notNull().default(false),
  criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
  atualizado_em: text('atualizado_em').notNull().default(sql`(datetime('now'))`),
  ultimo_login_em: text('ultimo_login_em'),
  /** Quando a senha provisória deixa de valer (só enquanto `trocar_senha` for verdadeiro). */
  provisoria_expira_em: text('provisoria_expira_em'),
});

/** Sessões de login. Só o hash (SHA-256) do token vai para o banco; o token fica no cookie. */
export const sessoes = sqliteTable(
  'sessoes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    token_hash: text('token_hash').notNull().unique(),
    usuario_id: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    criado_em: text('criado_em').notNull().default(sql`(datetime('now'))`),
    expira_em: text('expira_em').notNull(),
    ip: text('ip'),
    agente: text('agente'),
    /** Última atividade (para o limite de inatividade). Vazio = igual a `criado_em`. */
    ultimo_uso_em: text('ultimo_uso_em'),
  },
  (t) => ({
    porUsuario: index('idx_sessoes_usuario').on(t.usuario_id),
  }),
);

/**
 * Trilha de auditoria: quem fez o quê, quando e de onde. `usuario_login` é copiado
 * (sem chave estrangeira) para o registro sobreviver à exclusão ou desativação do usuário.
 */
export const auditoria = sqliteTable(
  'auditoria',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    quando: text('quando').notNull().default(sql`(datetime('now'))`),
    usuario_id: integer('usuario_id'),
    usuario_login: text('usuario_login'),
    /** 'requisicao' (alteração na API), 'login', 'login_falhou', 'logout', 'senha_alterada', 'acesso_negado', 'exportacao', 'limpeza'. */
    evento: text('evento').notNull(),
    metodo: text('metodo'),
    /** Rota com parâmetros (ex.: /ativos/:codigo) e o caminho real acessado. */
    rota: text('rota'),
    caminho: text('caminho'),
    status: integer('status'),
    entidade: text('entidade'),
    codigo: text('codigo'),
    ip: text('ip'),
    detalhes: text('detalhes'),
    /** Corrente de integridade: hash do registro anterior e hash deste (veja auditoria.service.ts). */
    hash_anterior: text('hash_anterior'),
    hash: text('hash'),
  },
  (t) => ({
    porQuando: index('idx_auditoria_quando').on(t.quando),
    porUsuario: index('idx_auditoria_usuario').on(t.usuario_login),
  }),
);
