/** Cadastro das regras de alerta (tabela `alertas_regras`). */
import { eq } from 'drizzle-orm';
import { db } from '@force/db/client';
import { alertasRegras } from '@force/db/schema';
import {
  validarRegra,
  type RegraAlerta,
} from '@force/shared';
import { badRequest, notFound } from '../../shared/errors.js';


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

export function buscar(id: number): AlertaSalvo {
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
