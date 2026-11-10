/**
 * @module @force/shared/domain/alertas
 *
 * Alertas personalizados: o dono monta regras do tipo
 * "Pneu · sulco < 4 mm **e** sem veículo" em Configurações → Alertas.
 *
 * Este módulo define o **catálogo de campos** por entidade, os operadores,
 * a validação de uma regra e a avaliação contra um registro. É puro: a API
 * monta os registros (com campos calculados como `sulco_mm`) e a tela usa o
 * mesmo catálogo para montar os formulários.
 */

export type Entidade = 'pneu' | 'ativo' | 'sub_ativo' | 'evento';
export type TipoCampo = 'numero' | 'texto' | 'booleano' | 'enum';
export type Severidade = 'info' | 'atencao' | 'critico';
export type Combinador = 'todas' | 'qualquer';
export type Operador =
  | 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq'
  | 'contem' | 'nao_contem' | 'vazio' | 'preenchido';

export type CampoDef = {
  chave: string;
  label: string;
  tipo: TipoCampo;
  unidade?: string;
  dica?: string;
  opcoes?: Array<{ valor: string; label: string }>;
};

export type EntidadeDef = {
  label: string;
  plural: string;
  /** Rota da tela onde o usuário vê esses itens. */
  href: string;
  campos: CampoDef[];
};

const CLASSES_OPCOES = [
  { valor: 'A', label: 'A' },
  { valor: 'B', label: 'B' },
  { valor: 'C', label: 'C' },
  { valor: 'D', label: 'D' },
];

export const ENTIDADES: Record<Entidade, EntidadeDef> = {
  pneu: {
    label: 'Pneu',
    plural: 'pneus',
    href: '/pneus',
    campos: [
      { chave: 'codigo', label: 'Código', tipo: 'texto' },
      { chave: 'ativo', label: 'Veículo (código)', tipo: 'texto' },
      { chave: 'sem_ativo', label: 'Em estoque (sem veículo)', tipo: 'booleano' },
      { chave: 'marca', label: 'Marca', tipo: 'texto' },
      { chave: 'medida', label: 'Medida', tipo: 'texto' },
      { chave: 'eixo', label: 'Eixo', tipo: 'texto' },
      { chave: 'lado', label: 'Lado', tipo: 'texto' },
      { chave: 'dot', label: 'DOT', tipo: 'texto' },
      { chave: 'sulco_mm', label: 'Sulco', tipo: 'numero', unidade: 'mm' },
      { chave: 'idade_dot_anos', label: 'Idade pelo DOT', tipo: 'numero', unidade: 'anos' },
      { chave: 'dias_instalado', label: 'Tempo desde a instalação', tipo: 'numero', unidade: 'dias' },
      { chave: 'km_instalacao', label: 'Km na instalação', tipo: 'numero', unidade: 'km' },
    ],
  },
  ativo: {
    label: 'Ativo',
    plural: 'ativos',
    href: '/ativos',
    campos: [
      { chave: 'codigo', label: 'Código', tipo: 'texto' },
      { chave: 'placa', label: 'Placa', tipo: 'texto' },
      { chave: 'contrato', label: 'Contrato', tipo: 'texto', dica: 'Use a sigla (ex.: SPS)' },
      { chave: 'tipo', label: 'Tipo', tipo: 'texto' },
      { chave: 'marca', label: 'Marca', tipo: 'texto' },
      { chave: 'modelo', label: 'Modelo', tipo: 'texto' },
      { chave: 'ano', label: 'Ano', tipo: 'numero' },
      { chave: 'idade_anos', label: 'Idade do veículo', tipo: 'numero', unidade: 'anos' },
      { chave: 'titular', label: 'Titular', tipo: 'texto' },
      { chave: 'status', label: 'Status patrimonial', tipo: 'texto' },
      {
        chave: 'tipo_posse', label: 'Tipo de posse', tipo: 'enum',
        opcoes: [{ valor: 'proprio', label: 'Próprio' }, { valor: 'terceirizado', label: 'Terceirizado' }],
      },
      {
        chave: 'classe', label: 'Classe', tipo: 'enum',
        opcoes: [...CLASSES_OPCOES, { valor: 'ND', label: 'N/D' }],
      },
      { chave: 'disponivel', label: 'Disponível', tipo: 'booleano' },
      { chave: 'pendencias', label: 'Pendências abertas', tipo: 'numero' },
      { chave: 'sem_checklist', label: 'Sem link de checklist', tipo: 'booleano' },
      { chave: 'eventos_abertos', label: 'Eventos em aberto', tipo: 'numero' },
      { chave: 'dias_sem_atualizacao', label: 'Sem atualização há', tipo: 'numero', unidade: 'dias' },
    ],
  },
  sub_ativo: {
    label: 'Sub-ativo',
    plural: 'sub-ativos',
    href: '/sub-ativos',
    campos: [
      { chave: 'codigo', label: 'Código', tipo: 'texto' },
      { chave: 'ativo_pai', label: 'Ativo pai (código)', tipo: 'texto' },
      { chave: 'tipo', label: 'Tipo', tipo: 'texto' },
      { chave: 'marca', label: 'Marca', tipo: 'texto' },
      { chave: 'modelo', label: 'Modelo', tipo: 'texto' },
      { chave: 'status', label: 'Status', tipo: 'texto' },
      {
        chave: 'classe', label: 'Classe', tipo: 'enum',
        opcoes: [...CLASSES_OPCOES, { valor: 'ND', label: 'N/D' }],
      },
      { chave: 'disponivel', label: 'Disponível', tipo: 'booleano' },
      { chave: 'dias_sem_atualizacao', label: 'Sem atualização há', tipo: 'numero', unidade: 'dias' },
    ],
  },
  evento: {
    label: 'Evento',
    plural: 'eventos',
    href: '/eventos',
    campos: [
      { chave: 'codigo', label: 'Código', tipo: 'texto' },
      { chave: 'tipo', label: 'Tipo', tipo: 'texto' },
      { chave: 'status', label: 'Status', tipo: 'texto' },
      { chave: 'classe_momento', label: 'Classe no momento', tipo: 'enum', opcoes: CLASSES_OPCOES },
      { chave: 'responsavel', label: 'Responsável', tipo: 'texto' },
      { chave: 'sem_responsavel', label: 'Sem responsável', tipo: 'booleano' },
      { chave: 'encerrado', label: 'Encerrado (resolvido/cancelado)', tipo: 'booleano' },
      {
        chave: 'dias_aberto', label: 'Aberto há', tipo: 'numero', unidade: 'dias',
        dica: 'Só conta eventos em aberto',
      },
      {
        chave: 'dias_para_prazo', label: 'Dias até o prazo', tipo: 'numero', unidade: 'dias',
        dica: 'Negativo = atrasado. Só conta eventos em aberto com prazo',
      },
      { chave: 'atrasado', label: 'Prazo vencido', tipo: 'booleano' },
    ],
  },
};

export const OPERADORES_POR_TIPO: Record<TipoCampo, Operador[]> = {
  numero: ['gt', 'gte', 'lt', 'lte', 'eq', 'neq', 'vazio', 'preenchido'],
  texto: ['eq', 'neq', 'contem', 'nao_contem', 'vazio', 'preenchido'],
  booleano: ['eq'],
  enum: ['eq', 'neq', 'vazio', 'preenchido'],
};

export const ROTULO_OPERADOR: Record<Operador, string> = {
  gt: 'maior que',
  gte: 'maior ou igual a',
  lt: 'menor que',
  lte: 'menor ou igual a',
  eq: 'é igual a',
  neq: 'é diferente de',
  contem: 'contém',
  nao_contem: 'não contém',
  vazio: 'está vazio',
  preenchido: 'está preenchido',
};

export const ROTULO_SEVERIDADE: Record<Severidade, string> = {
  info: 'Informativo',
  atencao: 'Atenção',
  critico: 'Crítico',
};

export const ROTULO_COMBINADOR: Record<Combinador, string> = {
  todas: 'Todas as condições (E)',
  qualquer: 'Qualquer condição (OU)',
};

export type Valor = string | number | boolean | null;

export type Condicao = { campo: string; operador: Operador; valor?: Valor };

export type RegraAlerta = {
  nome: string;
  entidade: Entidade;
  severidade: Severidade;
  combinador: Combinador;
  condicoes: Condicao[];
};

/** Linha já com os campos calculados (ex.: `sulco_mm`). */
export type Registro = Record<string, Valor | undefined>;

export const MAX_CONDICOES = 10;

export function campoDe(entidade: Entidade, chave: string): CampoDef | undefined {
  return ENTIDADES[entidade].campos.find((c) => c.chave === chave);
}

function norm(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function vazio(v: Valor | undefined): boolean {
  return v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
}

export function avaliarCondicao(campo: CampoDef, cond: Condicao, valor: Valor | undefined): boolean {
  if (cond.operador === 'vazio') return vazio(valor);
  if (cond.operador === 'preenchido') return !vazio(valor);

  const alvo = cond.valor;
  switch (campo.tipo) {
    case 'numero': {
      if (vazio(valor) || typeof alvo !== 'number') return false;
      const n = typeof valor === 'number' ? valor : Number(valor);
      if (!Number.isFinite(n)) return false;
      switch (cond.operador) {
        case 'gt': return n > alvo;
        case 'gte': return n >= alvo;
        case 'lt': return n < alvo;
        case 'lte': return n <= alvo;
        case 'eq': return n === alvo;
        case 'neq': return n !== alvo;
        default: return false;
      }
    }
    case 'booleano': {
      if (typeof alvo !== 'boolean') return false;
      return Boolean(valor) === alvo;
    }
    case 'texto':
    case 'enum': {
      if (typeof alvo !== 'string') return false;
      const v = vazio(valor) ? '' : norm(String(valor));
      const a = norm(alvo);
      switch (cond.operador) {
        case 'eq': return !vazio(valor) && v === a;
        case 'neq': return v !== a;
        case 'contem': return v.includes(a);
        case 'nao_contem': return !v.includes(a);
        default: return false;
      }
    }
  }
}

export function avaliarRegra(regra: RegraAlerta, registro: Registro): boolean {
  const resultados = regra.condicoes.map((c) => {
    const campo = campoDe(regra.entidade, c.campo);
    return campo ? avaliarCondicao(campo, c, registro[c.campo]) : false;
  });
  if (resultados.length === 0) return false;
  return regra.combinador === 'todas' ? resultados.every(Boolean) : resultados.some(Boolean);
}

export function descreverCondicao(entidade: Entidade, cond: Condicao): string {
  const campo = campoDe(entidade, cond.campo);
  if (!campo) return cond.campo;
  const op = ROTULO_OPERADOR[cond.operador];
  if (cond.operador === 'vazio' || cond.operador === 'preenchido') return `${campo.label} ${op}`;
  let v: string;
  if (campo.tipo === 'booleano') v = cond.valor ? 'sim' : 'não';
  else if (campo.tipo === 'enum') v = campo.opcoes?.find((o) => o.valor === cond.valor)?.label ?? String(cond.valor);
  else v = `${cond.valor}${campo.unidade ? ` ${campo.unidade}` : ''}`;
  return `${campo.label} ${op} ${v}`;
}

export type ResultadoValidacao =
  | { ok: true; regra: RegraAlerta }
  | { ok: false; erros: string[] };

const ENTIDADES_VALIDAS = Object.keys(ENTIDADES) as Entidade[];

/** Valida e normaliza uma regra vinda do cliente. */
export function validarRegra(entrada: unknown): ResultadoValidacao {
  const erros: string[] = [];
  const e = (entrada ?? {}) as Record<string, unknown>;

  const nome = typeof e.nome === 'string' ? e.nome.trim() : '';
  if (!nome) erros.push('Dê um nome ao alerta');
  else if (nome.length > 80) erros.push('O nome pode ter no máximo 80 caracteres');

  const entidade = e.entidade as Entidade;
  if (!ENTIDADES_VALIDAS.includes(entidade)) erros.push('Escolha o que o alerta vigia');

  const severidade = e.severidade as Severidade;
  if (!['info', 'atencao', 'critico'].includes(severidade)) erros.push('Escolha a severidade');

  const combinador = e.combinador as Combinador;
  if (!['todas', 'qualquer'].includes(combinador)) erros.push('Escolha como combinar as condições');

  const bruto = Array.isArray(e.condicoes) ? e.condicoes : [];
  if (bruto.length === 0) erros.push('Adicione pelo menos uma condição');
  if (bruto.length > MAX_CONDICOES) erros.push(`No máximo ${MAX_CONDICOES} condições`);

  const condicoes: Condicao[] = [];
  if (ENTIDADES_VALIDAS.includes(entidade)) {
    bruto.slice(0, MAX_CONDICOES).forEach((item, i) => {
      const c = (item ?? {}) as Record<string, unknown>;
      const n = i + 1;
      const campo = typeof c.campo === 'string' ? campoDe(entidade, c.campo) : undefined;
      if (!campo) return void erros.push(`Condição ${n}: escolha um campo`);
      const operador = c.operador as Operador;
      if (!OPERADORES_POR_TIPO[campo.tipo].includes(operador)) {
        return void erros.push(`Condição ${n}: operador inválido para "${campo.label}"`);
      }
      if (operador === 'vazio' || operador === 'preenchido') {
        return void condicoes.push({ campo: campo.chave, operador });
      }
      let valor: Valor | undefined = c.valor as Valor | undefined;
      if (campo.tipo === 'numero') {
        const num = typeof valor === 'string' && valor.trim() !== '' ? Number(valor.replace(',', '.')) : valor;
        if (typeof num !== 'number' || !Number.isFinite(num)) {
          return void erros.push(`Condição ${n}: informe um número`);
        }
        valor = num;
      } else if (campo.tipo === 'booleano') {
        if (typeof valor !== 'boolean') return void erros.push(`Condição ${n}: escolha sim ou não`);
      } else if (campo.tipo === 'enum') {
        if (typeof valor !== 'string' || !campo.opcoes?.some((o) => o.valor === valor)) {
          return void erros.push(`Condição ${n}: escolha uma opção`);
        }
      } else {
        if (typeof valor !== 'string' || !valor.trim()) return void erros.push(`Condição ${n}: informe um valor`);
        if (valor.length > 100) return void erros.push(`Condição ${n}: valor longo demais`);
        valor = valor.trim();
      }
      condicoes.push({ campo: campo.chave, operador, valor });
    });
  }

  if (erros.length) return { ok: false, erros };
  return { ok: true, regra: { nome, entidade, severidade, combinador, condicoes } };
}
