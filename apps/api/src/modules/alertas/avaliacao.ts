/** Avalia as regras sobre os registros, aplica baixas (adiado/tratado) e monta a Central de alertas. */
import { and, eq, lt } from 'drizzle-orm';
import { db } from '@force/db/client';
import { alertasBaixas } from '@force/db/schema';
import {
  avaliarRegra,
  ENTIDADES,
  mensagemPadrao,
  renderizarMensagem,
  type Entidade,
  type RegraAlerta,
} from '@force/shared';
import { badRequest } from '../../shared/errors.js';
import { criarContexto, type Contexto, type RegistroComRotulo } from './contexto.js';
import { registrosDe } from './registros.js';
import { listarAtivas, buscar } from './crud.js';

export type EstadoItem = 'pendente' | 'adiado' | 'tratado';

export type ItemAchado = {
  item: string;
  rotulo: string;
  mensagem: string;
  estado: EstadoItem;
  /** Para itens adiados: data (YYYY-MM-DD) em que voltam a aparecer. */
  ate: string | null;
};

type Baixa = typeof alertasBaixas.$inferSelect;

/** Baixas por alerta → item. Adiamentos vencidos já não valem. */
function carregarBaixas(ctx: Contexto): Map<number, Map<string, Baixa>> {
  const mapa = new Map<number, Map<string, Baixa>>();
  for (const b of db.select().from(alertasBaixas).all()) {
    if (b.tipo === 'adiado' && b.ate && b.ate <= ctx.hoje) continue;
    const dentro = mapa.get(b.alerta_id) ?? new Map<string, Baixa>();
    dentro.set(b.item, b);
    mapa.set(b.alerta_id, dentro);
  }
  return mapa;
}

function mensagemDe(regra: RegraAlerta, x: RegistroComRotulo): string {
  const modelo = regra.mensagem?.trim();
  return modelo
    ? renderizarMensagem(regra.entidade, modelo, x.dados)
    : mensagemPadrao(regra.entidade, regra.nome, x.dados);
}

/** Todos os itens que a regra pega, com o estado de cada um. */
export function achados(
  ctx: Contexto,
  regra: RegraAlerta,
  baixas?: Map<string, Baixa>,
): ItemAchado[] {
  return registrosDe(ctx, regra.entidade)
    .filter((x) => avaliarRegra(regra, x.dados))
    .map((x) => {
      const b = baixas?.get(x.item);
      return {
        item: x.item,
        rotulo: x.rotulo,
        mensagem: mensagemDe(regra, x),
        estado: (b ? b.tipo : 'pendente') as EstadoItem,
        ate: b?.tipo === 'adiado' ? b.ate : null,
      };
    });
}

export type ResultadoAvaliacao = { total: number; amostra: string[]; mensagens: string[] };

const TAMANHO_AMOSTRA = 5;

/** Resumo usado no teste do editor e no sino: só conta os itens pendentes. */
export function avaliar(
  regra: RegraAlerta,
  ctx: Contexto,
  baixas?: Map<string, Baixa>,
): ResultadoAvaliacao {
  const pendentes = achados(ctx, regra, baixas).filter((x) => x.estado === 'pendente');
  const topo = pendentes.slice(0, TAMANHO_AMOSTRA);
  return {
    total: pendentes.length,
    amostra: topo.map((x) => x.rotulo),
    mensagens: topo.map((x) => x.mensagem),
  };
}

export type AlertaCentral = {
  id: number;
  nome: string;
  severidade: RegraAlerta['severidade'];
  entidade: Entidade;
  href: string;
  plural: string;
  itens: ItemAchado[];
};

/** Central: cada alerta ativo com todos os seus itens (pendentes, adiados e tratados). */
export function montarCentral(ctx: Contexto = criarContexto()): AlertaCentral[] {
  const baixas = carregarBaixas(ctx);
  limparBaixasObsoletas(ctx, baixas);
  return listarAtivas().map((regra) => ({
    id: regra.id,
    nome: regra.nome,
    severidade: regra.severidade,
    entidade: regra.entidade,
    href: ENTIDADES[regra.entidade].href,
    plural: ENTIDADES[regra.entidade].plural,
    itens: achados(ctx, regra, baixas.get(regra.id)),
  }));
}

/** Resultado por alerta ativo, para o sino de notificações. */
export function resumoParaNotificacoes(ctx: Contexto) {
  const baixas = carregarBaixas(ctx);
  return listarAtivas().map((regra) => ({
    regra,
    ...avaliar(regra, ctx, baixas.get(regra.id)),
  }));
}

/** "Tratado" some sozinho quando o item deixa de bater na regra; adiamentos vencidos são apagados. */
function limparBaixasObsoletas(ctx: Contexto, baixas: Map<number, Map<string, Baixa>>): void {
  const regras = new Map(listarAtivas().map((r) => [r.id, r]));
  for (const [alertaId, itens] of baixas) {
    const regra = regras.get(alertaId);
    if (!regra) continue;
    const vivos = new Set(achados(ctx, regra).map((x) => x.item));
    for (const [item, b] of itens) {
      if (b.tipo === 'tratado' && !vivos.has(item)) {
        db.delete(alertasBaixas).where(eq(alertasBaixas.id, b.id)).run();
        itens.delete(item);
      }
    }
  }
  db.delete(alertasBaixas)
    .where(and(eq(alertasBaixas.tipo, 'adiado'), lt(alertasBaixas.ate, ctx.hoje)))
    .run();
}

export const DIAS_ADIAMENTO = [1, 7, 30] as const;

/** Adia ou marca como tratado um item de um alerta. */
export function darBaixa(
  alertaId: number,
  item: string,
  tipo: 'adiado' | 'tratado',
  dias?: number,
): void {
  buscar(alertaId);
  if (!item.trim() || item.length > 120) throw badRequest('Item inválido');
  let ate: string | null = null;
  if (tipo === 'adiado') {
    if (!dias || !(DIAS_ADIAMENTO as readonly number[]).includes(dias)) {
      throw badRequest('Adie por 1, 7 ou 30 dias');
    }
    ate = criarContexto().r.daquiXDiasISO(dias);
  }
  db.insert(alertasBaixas)
    .values({ alerta_id: alertaId, item, tipo, ate })
    .onConflictDoUpdate({
      target: [alertasBaixas.alerta_id, alertasBaixas.item],
      set: { tipo, ate, criado_em: new Date().toISOString() },
    })
    .run();
}

export function desfazerBaixa(alertaId: number, item: string): void {
  buscar(alertaId);
  db.delete(alertasBaixas)
    .where(and(eq(alertasBaixas.alerta_id, alertaId), eq(alertasBaixas.item, item)))
    .run();
}
