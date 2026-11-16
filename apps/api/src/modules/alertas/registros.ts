/** Monta os registros (campos avaliáveis) de cada tipo de item: pneu, ativo, sub-ativo, evento e contrato. */
import { ativos, contratos, eventos, pneus } from '@force/db/schema';
import {
  eventoEncerrado,
  idadeDotEmAnos,
  type Entidade,
  type Registro,
} from '@force/shared';
import { paraISO } from '../../shared/relogio.js';
import { limpo, numero, diasAte, type Contexto, type RegistroComRotulo } from './contexto.js';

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
