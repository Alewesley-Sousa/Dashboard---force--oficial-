import {
  ENTIDADES,
  OPERADORES_POR_TIPO,
  campoDe,
  type CampoDef,
  type Combinador,
  type Entidade,
  type Operador,
  type Severidade,
} from '@force/shared';
import type { AlertaSalvo, RascunhoAlerta } from '../hooks/useAlertas';

/* ============================================================
   ESTADO DO EDITOR
   ============================================================ */

export type CondicaoEd = { campo: string; operador: Operador; valor: string | boolean };

export type EstadoEditor = {
  id?: number;
  nome: string;
  entidade: Entidade;
  severidade: Severidade;
  combinador: Combinador;
  condicoes: CondicaoEd[];
  mensagem?: string;
};

export function valorInicial(campo: CampoDef): string | boolean {
  if (campo.tipo === 'booleano') return true;
  if (campo.tipo === 'enum') return campo.opcoes?.[0]?.valor ?? '';
  return '';
}

export function condicaoNova(entidade: Entidade): CondicaoEd {
  const campo = ENTIDADES[entidade].campos[0]!;
  return { campo: campo.chave, operador: OPERADORES_POR_TIPO[campo.tipo][0]!, valor: valorInicial(campo) };
}

export function editorVazio(): EstadoEditor {
  return {
    nome: '',
    entidade: 'pneu',
    severidade: 'atencao',
    combinador: 'todas',
    condicoes: [condicaoNova('pneu')],
    mensagem: '',
  };
}

export function editorDe(a: AlertaSalvo): EstadoEditor {
  return {
    id: a.id,
    nome: a.nome,
    entidade: a.entidade,
    severidade: a.severidade,
    combinador: a.combinador,
    mensagem: a.mensagem ?? '',
    condicoes: a.condicoes.map((c) => {
      const campo = campoDe(a.entidade, c.campo);
      return {
        campo: c.campo,
        operador: c.operador,
        valor: c.valor === undefined || c.valor === null ? (campo ? valorInicial(campo) : '') : (c.valor as string | boolean),
      };
    }),
  };
}

export function paraRascunho(e: EstadoEditor): RascunhoAlerta & { id?: number } {
  return {
    id: e.id,
    nome: e.nome,
    entidade: e.entidade,
    severidade: e.severidade,
    combinador: e.combinador,
    mensagem: (e.mensagem ?? '').trim(),
    condicoes: e.condicoes.map((c) =>
      c.operador === 'vazio' || c.operador === 'preenchido'
        ? { campo: c.campo, operador: c.operador }
        : { campo: c.campo, operador: c.operador, valor: typeof c.valor === 'string' ? c.valor.trim() : c.valor },
    ),
  };
}


/** Campos agrupados para o seletor: primeiro os do próprio item, depois um grupo por tabela relacionada. */
export function camposAgrupados(entidade: Entidade): Array<{ grupo: string | null; campos: CampoDef[] }> {
  const grupos = new Map<string | null, CampoDef[]>();
  for (const c of ENTIDADES[entidade].campos) {
    const g = c.grupo ?? null;
    grupos.set(g, [...(grupos.get(g) ?? []), c]);
  }
  return [...grupos.entries()].map(([grupo, campos]) => ({ grupo, campos }));
}
