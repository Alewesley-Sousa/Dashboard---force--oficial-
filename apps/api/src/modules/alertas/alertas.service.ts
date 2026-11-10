import { eq, isNull } from 'drizzle-orm';
import { db } from '@force/db/client';
import { alertasRegras, ativos, eventos, pneus, subAtivos } from '@force/db/schema';
import {
  avaliarRegra,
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

/** Registro + rótulo para mostrar nos exemplos. */
export type RegistroComRotulo = { rotulo: string; dados: Registro };

/* ---------- montagem dos registros por entidade ---------- */

function registrosPneu(r: Relogio, hoje: string): RegistroComRotulo[] {
  const linhas = db
    .select({ p: pneus, ativoCodigo: ativos.codigo })
    .from(pneus)
    .leftJoin(ativos, eq(pneus.ativo_pai_id, ativos.id))
    .where(isNull(pneus.excluido_em))
    .all();
  return linhas.map(({ p, ativoCodigo }) => {
    const idade = idadeDotEmAnos(limpo(p.dot));
    return {
      rotulo: p.codigo,
      dados: {
        codigo: p.codigo,
        ativo: ativoCodigo ?? null,
        sem_ativo: p.ativo_pai_id == null,
        marca: limpo(p.marca),
        medida: limpo(p.medida),
        eixo: limpo(p.eixo),
        lado: limpo(p.lado),
        dot: limpo(p.dot),
        sulco_mm: numero(p.sulco_atual),
        idade_dot_anos: idade === null ? null : Math.round(idade * 100) / 100,
        dias_instalado: diasAte(r, paraISO(p.data_instalacao), hoje),
        km_instalacao: p.km_instalacao ?? null,
      },
    };
  });
}

function abertosPorAlvo(coluna: 'ativo_id' | 'sub_ativo_id'): Map<number, number> {
  const mapa = new Map<number, number>();
  const linhas = db
    .select({ alvo: eventos[coluna], status: eventos.status })
    .from(eventos)
    .where(isNull(eventos.excluido_em))
    .all();
  for (const l of linhas) {
    if (l.alvo == null || eventoEncerrado(l.status)) continue;
    mapa.set(l.alvo, (mapa.get(l.alvo) ?? 0) + 1);
  }
  return mapa;
}

function registrosAtivo(r: Relogio, hoje: string): RegistroComRotulo[] {
  const abertos = abertosPorAlvo('ativo_id');
  const ano = r.anoAtual();
  return db
    .select()
    .from(ativos)
    .where(isNull(ativos.excluido_em))
    .all()
    .map((a) => ({
      rotulo: a.codigo,
      dados: {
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
        eventos_abertos: abertos.get(a.id) ?? 0,
        dias_sem_atualizacao: diasAte(r, paraISO(a.atualizado_em), hoje),
      },
    }));
}

function registrosSubAtivo(r: Relogio, hoje: string): RegistroComRotulo[] {
  const linhas = db
    .select({ s: subAtivos, paiCodigo: ativos.codigo })
    .from(subAtivos)
    .leftJoin(ativos, eq(subAtivos.ativo_pai_id, ativos.id))
    .where(isNull(subAtivos.excluido_em))
    .all();
  return linhas.map(({ s, paiCodigo }) => ({
    rotulo: s.codigo,
    dados: {
      codigo: s.codigo,
      ativo_pai: paiCodigo ?? null,
      tipo: limpo(s.tipo),
      marca: limpo(s.marca),
      modelo: limpo(s.modelo),
      status: limpo(s.status),
      classe: s.classe ?? null,
      disponivel: s.disponivel,
      dias_sem_atualizacao: diasAte(r, paraISO(s.atualizado_em), hoje),
    },
  }));
}

function registrosEvento(r: Relogio, hoje: string): RegistroComRotulo[] {
  return db
    .select()
    .from(eventos)
    .where(isNull(eventos.excluido_em))
    .all()
    .map((e) => {
      const encerrado = eventoEncerrado(e.status);
      const prazo = paraISO(e.prazo);
      const paraPrazo = !encerrado && prazo ? r.diasEntre(hoje, prazo) : null;
      return {
        rotulo: e.codigo ?? `#${e.id}`,
        dados: {
          codigo: e.codigo,
          tipo: limpo(e.tipo),
          status: limpo(e.status),
          classe_momento: e.classe_momento ?? null,
          responsavel: limpo(e.responsavel),
          sem_responsavel: !limpo(e.responsavel),
          encerrado,
          dias_aberto: encerrado ? null : diasAte(r, paraISO(e.data_evento), hoje),
          dias_para_prazo: paraPrazo,
          atrasado: paraPrazo !== null && paraPrazo < 0,
        },
      };
    });
}

export function carregarRegistros(entidade: Entidade, config: ConfigRegras): RegistroComRotulo[] {
  const r = criarRelogio(config.fuso_horario);
  const hoje = r.hojeISO();
  switch (entidade) {
    case 'pneu': return registrosPneu(r, hoje);
    case 'ativo': return registrosAtivo(r, hoje);
    case 'sub_ativo': return registrosSubAtivo(r, hoje);
    case 'evento': return registrosEvento(r, hoje);
  }
}

export type ResultadoAvaliacao = { total: number; amostra: string[] };

const TAMANHO_AMOSTRA = 5;

export function avaliar(
  regra: RegraAlerta,
  config: ConfigRegras = obterConfig(),
  cache?: Map<Entidade, RegistroComRotulo[]>,
): ResultadoAvaliacao {
  let registros = cache?.get(regra.entidade);
  if (!registros) {
    registros = carregarRegistros(regra.entidade, config);
    cache?.set(regra.entidade, registros);
  }
  const achados = registros.filter((x) => avaliarRegra(regra, x.dados));
  return { total: achados.length, amostra: achados.slice(0, TAMANHO_AMOSTRA).map((x) => x.rotulo) };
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
