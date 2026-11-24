/**
 * Itens que existem no sistema mas não aparecem mais na planilha sincronizada.
 * Nada é apagado automaticamente: o usuário decide (manter ou mandar para a Lixeira).
 *
 * A detecção só roda na sincronização com a planilha oficial (Google). Um envio
 * manual pode ser parcial, e tratá-lo como "a lista completa" apontaria itens
 * ausentes que não estão ausentes.
 */
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { ativos, eventos, itensAusentes, pneus, subAtivos } from '@force/db/schema';
import { chaveCodigo, normalizarLinha, type EntidadeSync } from '@force/shared';
import type { LinhaCrua } from '../imports/leitor-planilha.js';
import { notFound } from '../../shared/errors.js';
import { excluirSoft as excluirAtivo } from '../ativos/ativos.service.js';
import { excluirSoft as excluirSubAtivo } from '../sub-ativos/sub-ativos.service.js';
import { excluirSoft as excluirPneu } from '../pneus/pneus.service.js';
import { excluirSoft as excluirEvento } from '../eventos/eventos.service.js';

export type AbasPlanilha = {
  ativos: LinhaCrua[];
  sub_ativos: LinhaCrua[];
  pneus: LinhaCrua[];
  eventos: LinhaCrua[];
};

const ABA_DE: Record<EntidadeSync, keyof AbasPlanilha> = {
  ativo: 'ativos',
  sub_ativo: 'sub_ativos',
  pneu: 'pneus',
  evento: 'eventos',
};

/** Códigos do sistema (não excluídos) de cada entidade. Eventos sem código não entram. */
function codigosDoSistema(entidade: EntidadeSync): string[] {
  const tabela = { ativo: ativos, sub_ativo: subAtivos, pneu: pneus, evento: eventos }[entidade] as any;
  const filtro =
    entidade === 'evento'
      ? and(isNull(tabela.excluido_em), isNotNull(tabela.codigo))
      : isNull(tabela.excluido_em);
  return (db.select({ codigo: tabela.codigo }).from(tabela).where(filtro).all() as { codigo: string }[]).map(
    (r) => r.codigo,
  );
}

function codigosDaPlanilha(entidade: EntidadeSync, linhas: LinhaCrua[]): Set<string> {
  const set = new Set<string>();
  for (const linha of linhas) {
    const norm = normalizarLinha(linha, entidade) as Record<string, unknown>;
    const c = chaveCodigo(norm.codigo);
    if (c) set.add(c);
  }
  return set;
}

export type ResultadoAusentes = Record<EntidadeSync, { pendentes: number; novos: number } | null>;

/**
 * Compara o sistema com a planilha e atualiza a lista de ausentes. Uma aba sem
 * nenhum código (inexistente ou vazia) é ignorada: não dá para afirmar que
 * "sumiu tudo". O que já foi marcado como "mantido" continua mantido.
 */
export function registrarAusentes(abas: AbasPlanilha): ResultadoAusentes {
  const resultado = { ativo: null, sub_ativo: null, pneu: null, evento: null } as ResultadoAusentes;

  db.transaction(() => {
    for (const entidade of Object.keys(ABA_DE) as EntidadeSync[]) {
      const naPlanilha = codigosDaPlanilha(entidade, abas[ABA_DE[entidade]] ?? []);
      if (naPlanilha.size === 0) continue;

      const ausentes = codigosDoSistema(entidade).filter((c) => !naPlanilha.has(chaveCodigo(c)));
      const conjunto = new Set(ausentes);

      const existentes = db.select().from(itensAusentes).where(eq(itensAusentes.entidade, entidade)).all();
      const jaMarcados = new Set(existentes.map((e) => e.codigo));

      // Voltou para a planilha (ou saiu do sistema): deixa de ser ausente.
      for (const e of existentes) {
        if (!conjunto.has(e.codigo)) db.delete(itensAusentes).where(eq(itensAusentes.id, e.id)).run();
      }
      let novos = 0;
      for (const codigo of ausentes) {
        if (jaMarcados.has(codigo)) continue;
        db.insert(itensAusentes).values({ entidade, codigo }).run();
        novos++;
      }

      const pendentes =
        db
          .select({ n: sql<number>`count(*)` })
          .from(itensAusentes)
          .where(and(eq(itensAusentes.entidade, entidade), eq(itensAusentes.estado, 'pendente')))
          .get()?.n ?? 0;
      resultado[entidade] = { pendentes, novos };
    }
  });

  return resultado;
}

/* ---------- leitura ---------- */

export type ItemAusente = {
  id: number;
  entidade: EntidadeSync;
  codigo: string;
  /** Descrição curta para o usuário reconhecer o item. */
  descricao: string;
  estado: 'pendente' | 'mantido';
  detectado_em: string;
};

function descreverItem(entidade: EntidadeSync, codigo: string): string {
  const junta = (...p: (string | number | null | undefined)[]) =>
    p.filter((x) => x !== null && x !== undefined && String(x).trim() !== '' && x !== '-').join(' · ');
  if (entidade === 'ativo') {
    const a = db.select().from(ativos).where(eq(ativos.codigo, codigo)).get();
    return a ? junta(a.placa, a.tipo, a.modelo, a.contrato) : '';
  }
  if (entidade === 'sub_ativo') {
    const s = db.select().from(subAtivos).where(eq(subAtivos.codigo, codigo)).get();
    return s ? junta(s.tipo, s.marca, s.modelo, s.numero_serie) : '';
  }
  if (entidade === 'pneu') {
    const p = db.select().from(pneus).where(eq(pneus.codigo, codigo)).get();
    return p ? junta(p.marca, p.medida, p.posicao) : '';
  }
  const e = db.select().from(eventos).where(eq(eventos.codigo, codigo)).get();
  return e ? junta(e.tipo, e.descricao.slice(0, 60)) : '';
}

export function listarAusentes(): { pendentes: ItemAusente[]; mantidos: ItemAusente[] } {
  const linhas = db.select().from(itensAusentes).orderBy(itensAusentes.entidade, itensAusentes.codigo).all();
  const itens = linhas.map<ItemAusente>((l) => ({
    id: l.id,
    entidade: l.entidade,
    codigo: l.codigo,
    descricao: descreverItem(l.entidade, l.codigo),
    estado: l.estado,
    detectado_em: l.detectado_em,
  }));
  return {
    pendentes: itens.filter((i) => i.estado === 'pendente'),
    mantidos: itens.filter((i) => i.estado === 'mantido'),
  };
}

export function contarAusentesPendentes(): number {
  return (
    db
      .select({ n: sql<number>`count(*)` })
      .from(itensAusentes)
      .where(eq(itensAusentes.estado, 'pendente'))
      .get()?.n ?? 0
  );
}

/* ---------- decisão do usuário ---------- */

function buscar(id: number) {
  const item = db.select().from(itensAusentes).where(eq(itensAusentes.id, id)).get();
  if (!item) throw notFound('Item ausente não encontrado');
  return item;
}

export function manterAusente(id: number): void {
  buscar(id);
  db.update(itensAusentes).set({ estado: 'mantido' }).where(eq(itensAusentes.id, id)).run();
}

export function reabrirAusente(id: number): void {
  buscar(id);
  db.update(itensAusentes).set({ estado: 'pendente' }).where(eq(itensAusentes.id, id)).run();
}

/** Manda o item para a Lixeira (exclusão lógica, reversível) e encerra o aviso. */
export function enviarAusenteParaLixeira(id: number): void {
  const item = buscar(id);
  const excluir = { ativo: excluirAtivo, sub_ativo: excluirSubAtivo, pneu: excluirPneu, evento: excluirEvento }[
    item.entidade
  ];
  try {
    excluir(item.codigo);
  } catch (err) {
    // Já estava na Lixeira ou não existe mais: o aviso perdeu o sentido.
    const jaResolvido = err instanceof Error && 'status' in err && [404, 409].includes((err as any).status);
    if (!jaResolvido) throw err;
  }
  db.delete(itensAusentes).where(eq(itensAusentes.id, id)).run();
}


export type AcaoLoteAusente = 'manter' | 'reabrir' | 'lixeira';

/** Aplica a mesma decisão a vários itens; um que falhe não impede os outros. */
export function aplicarAusentesEmLote(
  ids: number[],
  acao: AcaoLoteAusente,
): { ok: number; falhas: Array<{ id: number; erro: string }> } {
  const faz = { manter: manterAusente, reabrir: reabrirAusente, lixeira: enviarAusenteParaLixeira }[acao];
  const falhas: Array<{ id: number; erro: string }> = [];
  let ok = 0;
  for (const id of new Set(ids)) {
    try {
      faz(id);
      ok += 1;
    } catch (e) {
      falhas.push({ id, erro: e instanceof Error ? e.message : String(e) });
    }
  }
  return { ok, falhas };
}
