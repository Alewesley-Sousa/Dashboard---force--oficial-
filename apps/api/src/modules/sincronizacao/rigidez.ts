/**
 * Campos "rígidos": quando a planilha traz um valor diferente do que está no
 * sistema para um desses campos, a mudança NÃO é aplicada. Ela vira uma
 * pendência para o usuário aceitar ou rejeitar (tela Sincronização).
 *
 * Vale para a importação por planilha (Google ou envio manual) de registros
 * que já existem. Registros novos entram normalmente.
 */
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, configuracoes, contratos, mudancasPendentes, pneus, subAtivos } from '@force/db/schema';
import {
  CAMPOS_RIGIDOS_PADRAO,
  normalizarCamposRigidos,
  valoresIguais,
  type CamposRigidos,
} from '@force/shared';
import { notFound } from '../../shared/errors.js';
import { agoraSql } from '../../shared/agora-sql.js';

export type EntidadeRigida = keyof CamposRigidos;
export type OrigemSync = 'google' | 'manual';

const CHAVE_CONFIG = 'sync_campos_rigidos';

const TABELAS = { ativo: ativos, sub_ativo: subAtivos, pneu: pneus } as const;

/* ---------- configuração ---------- */

export function obterCamposRigidos(): CamposRigidos {
  const linha = db.select().from(configuracoes).where(eq(configuracoes.chave, CHAVE_CONFIG)).get();
  if (!linha) return structuredClone(CAMPOS_RIGIDOS_PADRAO);
  try {
    return normalizarCamposRigidos(JSON.parse(linha.valor));
  } catch {
    return structuredClone(CAMPOS_RIGIDOS_PADRAO);
  }
}

export function salvarCamposRigidos(entrada: unknown): CamposRigidos {
  const valor = JSON.stringify(normalizarCamposRigidos(entrada));
  db.insert(configuracoes)
    .values({ chave: CHAVE_CONFIG, valor })
    .onConflictDoUpdate({
      target: configuracoes.chave,
      set: { valor, atualizado_em: agoraSql() },
    })
    .run();
  return obterCamposRigidos();
}

/* ---------- aplicação na importação ---------- */

/**
 * Devolve o `payload` sem os campos rígidos que mudariam, registrando cada um
 * como pendência. Se a planilha voltou a concordar com o sistema, a pendência
 * antiga some. Uma proposta já rejeitada não reaparece enquanto a planilha
 * repetir o mesmo valor.
 */
export function aplicarRigidez<T extends Record<string, unknown>>(
  entidade: EntidadeRigida,
  codigo: string,
  atual: Record<string, unknown>,
  payload: T,
  origem: OrigemSync,
  rigidos: CamposRigidos = obterCamposRigidos(),
): Partial<T> {
  const saida: Record<string, unknown> = { ...payload };

  for (const campo of rigidos[entidade]) {
    if (!(campo in payload)) continue;
    const chave = and(
      eq(mudancasPendentes.entidade, entidade),
      eq(mudancasPendentes.codigo, codigo),
      eq(mudancasPendentes.campo, campo),
    );

    if (valoresIguais(atual[campo], payload[campo])) {
      db.delete(mudancasPendentes).where(chave).run();
      continue;
    }

    delete saida[campo];

    const valorAtual = JSON.stringify(atual[campo] ?? null);
    const valorNovo = JSON.stringify(payload[campo] ?? null);
    const existente = db.select().from(mudancasPendentes).where(chave).get();

    if (!existente) {
      db.insert(mudancasPendentes)
        .values({ entidade, codigo, campo, valor_atual: valorAtual, valor_novo: valorNovo, origem })
        .run();
    } else if (existente.estado === 'rejeitada' && existente.valor_novo === valorNovo) {
      continue;
    } else {
      db.update(mudancasPendentes)
        .set({
          valor_atual: valorAtual,
          valor_novo: valorNovo,
          origem,
          estado: 'pendente',
          atualizado_em: agoraSql(),
        })
        .where(chave)
        .run();
    }
  }

  return saida as Partial<T>;
}

/* ---------- decisão do usuário ---------- */

export type MudancaPendente = {
  id: number;
  entidade: EntidadeRigida | 'evento';
  codigo: string;
  campo: string;
  valor_atual: unknown;
  valor_novo: unknown;
  origem: OrigemSync;
  criado_em: string;
  atualizado_em: string;
};

const ler = (v: string): unknown => {
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

export function listarMudancas(): MudancaPendente[] {
  return db
    .select()
    .from(mudancasPendentes)
    .where(eq(mudancasPendentes.estado, 'pendente'))
    .orderBy(mudancasPendentes.entidade, mudancasPendentes.codigo, mudancasPendentes.campo)
    .all()
    .map((m) => ({
      id: m.id,
      entidade: m.entidade,
      codigo: m.codigo,
      campo: m.campo,
      valor_atual: ler(m.valor_atual),
      valor_novo: ler(m.valor_novo),
      origem: m.origem,
      criado_em: m.criado_em,
      atualizado_em: m.atualizado_em,
    }));
}

export function contarMudancasPendentes(): number {
  return (
    db
      .select({ n: sql<number>`count(*)` })
      .from(mudancasPendentes)
      .where(eq(mudancasPendentes.estado, 'pendente'))
      .get()?.n ?? 0
  );
}

function buscarPendente(id: number) {
  const m = db
    .select()
    .from(mudancasPendentes)
    .where(and(eq(mudancasPendentes.id, id), eq(mudancasPendentes.estado, 'pendente')))
    .get();
  if (!m) throw notFound('Mudança pendente não encontrada');
  return m;
}

/** Aplica o valor novo no registro e encerra a pendência. */
export function aceitarMudanca(id: number): void {
  const m = buscarPendente(id);
  db.transaction(() => {
    if (m.entidade !== 'evento') {
      const tabela = TABELAS[m.entidade] as any;
      const registro = db.select({ id: tabela.id }).from(tabela).where(eq(tabela.codigo, m.codigo)).get();
      if (registro) {
        const valor = ler(m.valor_novo);
        const set: Record<string, unknown> = { [m.campo]: valor };
        if (m.entidade !== 'pneu') set.atualizado_em = agoraSql();
        db.update(tabela).set(set).where(eq(tabela.id, registro.id)).run();
        if (m.entidade === 'ativo' && m.campo === 'contrato' && typeof valor === 'string' && valor !== '-') {
          db.insert(contratos).values({ sigla: valor, nome: valor }).onConflictDoNothing({ target: contratos.sigla }).run();
        }
      }
    }
    db.delete(mudancasPendentes).where(eq(mudancasPendentes.id, id)).run();
  });
}

/** Mantém o valor do sistema. A proposta não volta enquanto a planilha repetir o mesmo valor. */
export function rejeitarMudanca(id: number): void {
  buscarPendente(id);
  db.update(mudancasPendentes)
    .set({ estado: 'rejeitada', atualizado_em: agoraSql() })
    .where(eq(mudancasPendentes.id, id))
    .run();
}

export function aceitarTodas(): number {
  const ids = listarMudancas().map((m) => m.id);
  for (const id of ids) aceitarMudanca(id);
  return ids.length;
}

export function rejeitarTodas(): number {
  const ids = listarMudancas().map((m) => m.id);
  for (const id of ids) rejeitarMudanca(id);
  return ids.length;
}
