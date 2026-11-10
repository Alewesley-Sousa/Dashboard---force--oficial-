import { and, eq, isNull, lt } from 'drizzle-orm';
import { db } from '@force/db/client';
import { alertasBaixas, alertasRegras, ativos, contratos, eventos, pneus, subAtivos } from '@force/db/schema';
import {
  avaliarRegra,
  ENTIDADES,
  mensagemPadrao,
  renderizarMensagem,
  eventoEncerrado,
  idadeDotEmAnos,
  validarRegra,
  type ConfigRegras,
  type Entidade,
  type Registro,
  type RegraAlerta,
} from '@force/shared';
import { badRequest, notFound } from '../../shared/errors.js';
import { criarRelogio, paraISO, type Relogio } from '../../shared/relogio.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';

/* ---------- helpers ---------- */

/** Texto vazio, "-" (placeholder dos imports) e null contam como ausente. */
function limpo(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const t = String(v).trim();
  return t === '' || t === '-' ? null : t;
}

function numero(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined) return null;
  const t = String(v).trim().replace(',', '.');
  if (t === '' || t === '-') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function diasAte(r: Relogio, deISO: string | null, hoje: string): number | null {
  return deISO ? r.diasEntre(deISO, hoje) : null;
}

/** Registro de um item. `item` é a identificação estável (usada nas baixas). */
export type RegistroComRotulo = { item: string; rotulo: string; dados: Registro };

/* ---------- contexto: tudo carregado uma vez e cruzado em memória ---------- */

export type Contexto = {
  config: ConfigRegras;
  r: Relogio;
  hoje: string;
  memo: Map<Entidade, RegistroComRotulo[]>;
  ativos: (typeof ativos.$inferSelect)[];
  subs: (typeof subAtivos.$inferSelect)[];
  pneus: (typeof pneus.$inferSelect)[];
  eventos: (typeof eventos.$inferSelect)[];
  contratos: (typeof contratos.$inferSelect)[];
  ativoPorId: Map<number, typeof ativos.$inferSelect>;
};

export function criarContexto(config: ConfigRegras = obterConfig()): Contexto {
  const r = criarRelogio(config.fuso_horario);
  const todosAtivos = db.select().from(ativos).where(isNull(ativos.excluido_em)).all();
  return {
    config,
    r,
    hoje: r.hojeISO(),
    memo: new Map(),
    ativos: todosAtivos,
    subs: db.select().from(subAtivos).where(isNull(subAtivos.excluido_em)).all(),
    pneus: db.select().from(pneus).where(isNull(pneus.excluido_em)).all(),
    eventos: db.select().from(eventos).where(isNull(eventos.excluido_em)).all(),
    contratos: db.select().from(contratos).all(),
    ativoPorId: new Map(todosAtivos.map((a) => [a.id, a])),
  };
}

type EventoInfo = { abertos: number; atrasados: number; proximoPrazo: number | null };

function resumoEventos(ctx: Contexto, coluna: 'ativo_id' | 'sub_ativo_id'): Map<number, EventoInfo> {
  const mapa = new Map<number, EventoInfo>();
  for (const e of ctx.eventos) {
    const alvo = e[coluna];
    if (alvo == null || eventoEncerrado(e.status)) continue;
    const info = mapa.get(alvo) ?? { abertos: 0, atrasados: 0, proximoPrazo: null };
    info.abertos += 1;
    const prazo = paraISO(e.prazo);
    if (prazo) {
      const d = ctx.r.diasEntre(ctx.hoje, prazo);
      if (d < 0) info.atrasados += 1;
      if (info.proximoPrazo === null || d < info.proximoPrazo) info.proximoPrazo = d;
    }
    mapa.set(alvo, info);
  }
  return mapa;
}

function saudeDoPneu(ctx: Contexto, p: typeof pneus.$inferSelect) {
  const sulco = numero(p.sulco_atual);
  const idade = idadeDotEmAnos(limpo(p.dot));
  return {
    sulco,
    idade,
    critico: sulco !== null && sulco < ctx.config.sulco_critico_mm,
    atencao: sulco !== null && sulco >= ctx.config.sulco_critico_mm && sulco < ctx.config.sulco_atencao_mm,
    dotVencido: idade !== null && idade >= ctx.config.dot_vencido_anos,
  };
}

function registrosPneu(ctx: Contexto): RegistroComRotulo[] {
  return ctx.pneus.map((p) => {
    const a = p.ativo_pai_id != null ? ctx.ativoPorId.get(p.ativo_pai_id) : undefined;
    const { sulco, idade } = saudeDoPneu(ctx, p);
    return {
      item: p.codigo,
      rotulo: p.codigo,
      dados: {
        item: p.codigo,
        codigo: p.codigo,
        ativo: a?.codigo ?? null,
        sem_ativo: p.ativo_pai_id == null,
        marca: limpo(p.marca),
        medida: limpo(p.medida),
        eixo: limpo(p.eixo),
        lado: limpo(p.lado),
        dot: limpo(p.dot),
        sulco_mm: sulco,
        idade_dot_anos: idade === null ? null : Math.round(idade * 100) / 100,
        dias_instalado: p.data_instalacao ? diasAte(ctx.r, paraISO(p.data_instalacao), ctx.hoje) : null,
        km_instalacao: p.km_instalacao ?? null,
        ativo_classe: a ? (a.classe ?? 'ND') : null,
        ativo_disponivel: a ? a.disponivel : null,
        ativo_contrato: a ? limpo(a.contrato) : null,
        ativo_tipo: a ? limpo(a.tipo) : null,
      },
    };
  });
}

function registrosAtivo(ctx: Contexto): RegistroComRotulo[] {
  const ev = resumoEventos(ctx, 'ativo_id');
  const ano = ctx.r.anoAtual();
  const pneusPorAtivo = new Map<number, (typeof pneus.$inferSelect)[]>();
  for (const p of ctx.pneus) {
    if (p.ativo_pai_id == null) continue;
    pneusPorAtivo.set(p.ativo_pai_id, [...(pneusPorAtivo.get(p.ativo_pai_id) ?? []), p]);
  }
  const subsPorAtivo = new Map<number, number>();
  for (const s of ctx.subs) {
    if (s.ativo_pai_id != null) subsPorAtivo.set(s.ativo_pai_id, (subsPorAtivo.get(s.ativo_pai_id) ?? 0) + 1);
  }
  return ctx.ativos.map((a) => {
    const meus = (pneusPorAtivo.get(a.id) ?? []).map((p) => saudeDoPneu(ctx, p));
    const sulcos = meus.map((m) => m.sulco).filter((v): v is number => v !== null);
    const e = ev.get(a.id);
    return {
      item: a.codigo,
      rotulo: a.codigo,
      dados: {
        item: a.codigo,
        codigo: a.codigo,
        placa: limpo(a.placa),
        contrato: limpo(a.contrato),
        tipo: limpo(a.tipo),
        marca: limpo(a.marca),
        modelo: limpo(a.modelo),
        ano: a.ano ?? null,
        idade_anos: a.ano ? ano - a.ano : null,
        titular: limpo(a.titular),
        status: limpo(a.status),
        tipo_posse: a.tipo_posse ?? null,
        classe: a.classe ?? null,
        disponivel: a.disponivel,
        pendencias: numero(a.pendencias_abertas) ?? 0,
        sem_checklist: !limpo(a.link_checklist),
        dias_sem_atualizacao: diasAte(ctx.r, paraISO(a.atualizado_em), ctx.hoje),
        pneus: meus.length,
        pneus_criticos: meus.filter((m) => m.critico).length,
        pneus_atencao: meus.filter((m) => m.atencao).length,
        pneus_dot_vencido: meus.filter((m) => m.dotVencido).length,
        menor_sulco_mm: sulcos.length ? Math.min(...sulcos) : null,
        sub_ativos: subsPorAtivo.get(a.id) ?? 0,
        eventos_abertos: e?.abertos ?? 0,
        eventos_atrasados: e?.atrasados ?? 0,
        dias_proximo_prazo: e?.proximoPrazo ?? null,
      },
    };
  });
}

function registrosSubAtivo(ctx: Contexto): RegistroComRotulo[] {
  const ev = resumoEventos(ctx, 'sub_ativo_id');
  return ctx.subs.map((s) => {
    const pai = s.ativo_pai_id != null ? ctx.ativoPorId.get(s.ativo_pai_id) : undefined;
    const e = ev.get(s.id);
    return {
      item: s.codigo,
      rotulo: s.codigo,
      dados: {
        item: s.codigo,
        codigo: s.codigo,
        ativo_pai: pai?.codigo ?? null,
        tipo: limpo(s.tipo),
        marca: limpo(s.marca),
        modelo: limpo(s.modelo),
        status: limpo(s.status),
        classe: s.classe ?? null,
        disponivel: s.disponivel,
        dias_sem_atualizacao: diasAte(ctx.r, paraISO(s.atualizado_em), ctx.hoje),
        ativo_pai_classe: pai ? (pai.classe ?? 'ND') : null,
        ativo_pai_disponivel: pai ? pai.disponivel : null,
        ativo_pai_contrato: pai ? limpo(pai.contrato) : null,
        eventos_abertos: e?.abertos ?? 0,
        eventos_atrasados: e?.atrasados ?? 0,
      },
    };
  });
}

function registrosEvento(ctx: Contexto): RegistroComRotulo[] {
  const subPorId = new Map(ctx.subs.map((s) => [s.id, s]));
  return ctx.eventos.map((e) => {
    const encerrado = eventoEncerrado(e.status);
    const prazo = paraISO(e.prazo);
    const paraPrazo = !encerrado && prazo ? ctx.r.diasEntre(ctx.hoje, prazo) : null;
    const sub = e.sub_ativo_id != null ? subPorId.get(e.sub_ativo_id) : undefined;
    const donoId = e.ativo_id ?? sub?.ativo_pai_id ?? null;
    const dono = donoId != null ? ctx.ativoPorId.get(donoId) : undefined;
    const item = e.codigo ?? `#${e.id}`;
    return {
      item,
      rotulo: item,
      dados: {
        item,
        codigo: e.codigo,
        tipo: limpo(e.tipo),
        status: limpo(e.status),
        classe_momento: e.classe_momento ?? null,
        responsavel: limpo(e.responsavel),
        sem_responsavel: !limpo(e.responsavel),
        encerrado,
        dias_aberto: encerrado ? null : diasAte(ctx.r, paraISO(e.data_evento), ctx.hoje),
        dias_para_prazo: paraPrazo,
        atrasado: paraPrazo !== null && paraPrazo < 0,
        ativo: e.ativo_id != null ? (ctx.ativoPorId.get(e.ativo_id)?.codigo ?? null) : null,
        sub_ativo: sub?.codigo ?? null,
        alvo_classe: dono ? (dono.classe ?? 'ND') : null,
        alvo_contrato: dono ? limpo(dono.contrato) : null,
        alvo_disponivel: dono ? dono.disponivel : null,
      },
    };
  });
}

function registrosContrato(ctx: Contexto): RegistroComRotulo[] {
  const porSigla = new Map<string, Registro>();
  const siglaDe = (a: typeof ativos.$inferSelect | undefined) => (a ? limpo(a.contrato) : null);
  const ensure = (sigla: string, nome: string): Registro => {
    let d = porSigla.get(sigla);
    if (!d) {
      d = {
        item: sigla, sigla, nome, total_ativos: 0, ativos_indisponiveis: 0, pct_indisponiveis: 0,
        ativos_classe_d: 0, pneus_criticos: 0, eventos_abertos: 0, eventos_atrasados: 0,
      };
      porSigla.set(sigla, d);
    }
    return d;
  };
  const inc = (d: Registro, k: string) => { d[k] = (d[k] as number) + 1; };
  for (const c of ctx.contratos) ensure(c.sigla, c.nome);
  for (const a of ctx.ativos) {
    const s = siglaDe(a);
    if (!s) continue;
    const d = ensure(s, s);
    inc(d, 'total_ativos');
    if (!a.disponivel) inc(d, 'ativos_indisponiveis');
    if (a.classe === 'D') inc(d, 'ativos_classe_d');
  }
  for (const p of ctx.pneus) {
    const s = p.ativo_pai_id != null ? siglaDe(ctx.ativoPorId.get(p.ativo_pai_id)) : null;
    if (s && saudeDoPneu(ctx, p).critico) inc(ensure(s, s), 'pneus_criticos');
  }
  const subPorId = new Map(ctx.subs.map((x) => [x.id, x]));
  for (const e of ctx.eventos) {
    if (eventoEncerrado(e.status)) continue;
    const donoId = e.ativo_id ?? (e.sub_ativo_id != null ? subPorId.get(e.sub_ativo_id)?.ativo_pai_id : null) ?? null;
    const s = donoId != null ? siglaDe(ctx.ativoPorId.get(donoId)) : null;
    if (!s) continue;
    const d = ensure(s, s);
    inc(d, 'eventos_abertos');
    const prazo = paraISO(e.prazo);
    if (prazo && ctx.r.diasEntre(ctx.hoje, prazo) < 0) inc(d, 'eventos_atrasados');
  }
  return [...porSigla.values()].map((d) => {
    const total = d.total_ativos as number;
    d.pct_indisponiveis = total ? Math.round(((d.ativos_indisponiveis as number) / total) * 1000) / 10 : 0;
    return { item: d.sigla as string, rotulo: d.sigla as string, dados: d };
  });
}

/** Registros de uma entidade (memorizados no contexto). */
export function registrosDe(ctx: Contexto, entidade: Entidade): RegistroComRotulo[] {
  let reg = ctx.memo.get(entidade);
  if (!reg) {
    switch (entidade) {
      case 'pneu': reg = registrosPneu(ctx); break;
      case 'ativo': reg = registrosAtivo(ctx); break;
      case 'sub_ativo': reg = registrosSubAtivo(ctx); break;
      case 'evento': reg = registrosEvento(ctx); break;
      case 'contrato': reg = registrosContrato(ctx); break;
    }
    ctx.memo.set(entidade, reg);
  }
  return reg;
}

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

/* ---------- CRUD ---------- */

type Linha = typeof alertasRegras.$inferSelect;

export type AlertaSalvo = RegraAlerta & {
  id: number;
  ativa: boolean;
  criado_em: string;
  atualizado_em: string;
};

function paraSalvo(l: Linha): AlertaSalvo {
  let condicoes: RegraAlerta['condicoes'] = [];
  try {
    condicoes = JSON.parse(l.condicoes);
  } catch {
    /* regra corrompida: fica sem condições e nunca dispara */
  }
  return {
    id: l.id,
    nome: l.nome,
    entidade: l.entidade,
    severidade: l.severidade,
    combinador: l.combinador,
    condicoes,
    mensagem: l.mensagem,
    ativa: l.ativa,
    criado_em: l.criado_em,
    atualizado_em: l.atualizado_em,
  };
}

export function listar(): AlertaSalvo[] {
  return db.select().from(alertasRegras).orderBy(alertasRegras.id).all().map(paraSalvo);
}

function buscar(id: number): AlertaSalvo {
  const l = db.select().from(alertasRegras).where(eq(alertasRegras.id, id)).get();
  if (!l) throw notFound('Alerta não encontrado');
  return paraSalvo(l);
}

export function validarOuFalhar(entrada: unknown): RegraAlerta {
  const v = validarRegra(entrada);
  if (!v.ok) throw badRequest(v.erros.join('; '), { erros: v.erros });
  return v.regra;
}

export function criar(entrada: unknown): AlertaSalvo {
  const regra = validarOuFalhar(entrada);
  const ativa = (entrada as { ativa?: unknown })?.ativa !== false;
  const l = db
    .insert(alertasRegras)
    .values({ ...regra, condicoes: JSON.stringify(regra.condicoes), ativa })
    .returning()
    .get();
  return paraSalvo(l);
}

export function atualizar(id: number, entrada: Record<string, unknown>): AlertaSalvo {
  const atual = buscar(id);
  const soAtiva = Object.keys(entrada).length === 1 && typeof entrada.ativa === 'boolean';
  const regra = soAtiva ? atual : validarOuFalhar({ ...atual, ...entrada });
  const ativa = typeof entrada.ativa === 'boolean' ? entrada.ativa : atual.ativa;
  const l = db
    .update(alertasRegras)
    .set({
      nome: regra.nome,
      entidade: regra.entidade,
      severidade: regra.severidade,
      combinador: regra.combinador,
      condicoes: JSON.stringify(regra.condicoes),
      mensagem: regra.mensagem ?? null,
      ativa,
      atualizado_em: new Date().toISOString(),
    })
    .where(eq(alertasRegras.id, id))
    .returning()
    .get();
  return paraSalvo(l!);
}

export function excluir(id: number): void {
  buscar(id);
  db.delete(alertasRegras).where(eq(alertasRegras.id, id)).run();
}

/** Regras ativas, para o painel de notificações. */
export function listarAtivas(): AlertaSalvo[] {
  return db
    .select()
    .from(alertasRegras)
    .where(eq(alertasRegras.ativa, true))
    .orderBy(alertasRegras.id)
    .all()
    .map(paraSalvo);
}
