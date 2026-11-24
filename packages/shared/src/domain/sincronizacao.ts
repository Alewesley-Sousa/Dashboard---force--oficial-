/**
 * @module @force/shared/domain/sincronizacao
 *
 * Regras da sincronização com a planilha externa: quais campos são "rígidos"
 * (mudança exige aprovação do usuário) e como comparar valores. Puro, sem I/O.
 */

export type EntidadeSync = 'ativo' | 'sub_ativo' | 'pneu' | 'evento';

export const ENTIDADES_SYNC: readonly EntidadeSync[] = ['ativo', 'sub_ativo', 'pneu', 'evento'];

export const ROTULO_ENTIDADE_SYNC: Record<EntidadeSync, string> = {
  ativo: 'Ativo',
  sub_ativo: 'Sub-ativo',
  pneu: 'Pneu',
  evento: 'Evento',
};

export type CampoSync = { campo: string; rotulo: string };

/**
 * Campos que podem ser marcados como rígidos. Só entram colunas simples da
 * própria tabela (vínculos e campos derivados ficam de fora). Eventos não têm
 * campos rígidos: mudam naturalmente com o tempo.
 */
export const CAMPOS_SINCRONIZAVEIS: Record<Exclude<EntidadeSync, 'evento'>, CampoSync[]> = {
  ativo: [
    { campo: 'placa', rotulo: 'Placa' },
    { campo: 'chassi', rotulo: 'Chassi' },
    { campo: 'contrato', rotulo: 'Contrato' },
    { campo: 'tipo', rotulo: 'Tipo' },
    { campo: 'marca', rotulo: 'Marca' },
    { campo: 'modelo', rotulo: 'Modelo' },
    { campo: 'ano', rotulo: 'Ano' },
    { campo: 'titular', rotulo: 'Titular' },
    { campo: 'status', rotulo: 'Status' },
    { campo: 'classe', rotulo: 'Classe' },
    { campo: 'pendencias_abertas', rotulo: 'Pendências abertas' },
    { campo: 'link_checklist', rotulo: 'Link do checklist' },
    { campo: 'disponivel', rotulo: 'Disponível' },
  ],
  sub_ativo: [
    { campo: 'tipo', rotulo: 'Tipo' },
    { campo: 'numero_serie', rotulo: 'Nº de série' },
    { campo: 'marca', rotulo: 'Marca' },
    { campo: 'modelo', rotulo: 'Modelo' },
    { campo: 'status', rotulo: 'Status' },
    { campo: 'observacoes', rotulo: 'Observações' },
    { campo: 'classe', rotulo: 'Classe' },
    { campo: 'disponivel', rotulo: 'Disponível' },
  ],
  pneu: [
    { campo: 'marca', rotulo: 'Marca' },
    { campo: 'medida', rotulo: 'Medida' },
    { campo: 'dot', rotulo: 'DOT' },
    { campo: 'sulco_atual', rotulo: 'Sulco atual' },
    { campo: 'data_instalacao', rotulo: 'Data de instalação' },
    { campo: 'km_instalacao', rotulo: 'Km na instalação' },
    { campo: 'observacoes', rotulo: 'Observações' },
  ],
};

export type CamposRigidos = Record<Exclude<EntidadeSync, 'evento'>, string[]>;

/** Padrão: identificação do veículo e número de série mudam raramente e merecem revisão. */
export const CAMPOS_RIGIDOS_PADRAO: CamposRigidos = {
  ativo: ['placa', 'chassi', 'contrato'],
  sub_ativo: ['numero_serie'],
  pneu: [],
};

/** Aceita só campos conhecidos, sem repetir. Entrada inválida cai no padrão. */
export function normalizarCamposRigidos(entrada: unknown): CamposRigidos {
  const saida: CamposRigidos = { ativo: [], sub_ativo: [], pneu: [] };
  if (typeof entrada !== 'object' || entrada === null) return structuredClone(CAMPOS_RIGIDOS_PADRAO);
  const obj = entrada as Record<string, unknown>;
  for (const ent of Object.keys(saida) as (keyof CamposRigidos)[]) {
    const validos = new Set(CAMPOS_SINCRONIZAVEIS[ent].map((c) => c.campo));
    const lista = Array.isArray(obj[ent]) ? (obj[ent] as unknown[]) : [];
    saida[ent] = [...new Set(lista.filter((c): c is string => typeof c === 'string' && validos.has(c)))];
  }
  return saida;
}

export function rotuloDoCampo(entidade: EntidadeSync, campo: string): string {
  if (entidade === 'evento') return campo;
  return CAMPOS_SINCRONIZAVEIS[entidade].find((c) => c.campo === campo)?.rotulo ?? campo;
}

/** Texto vazio, "-" e null contam como "sem valor"; números e textos comparam como texto. */
export function valorSync(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  const t = String(v).trim();
  return t === '' || t === '-' ? null : t;
}

export function valoresIguais(a: unknown, b: unknown): boolean {
  return valorSync(a) === valorSync(b);
}

/** Chave de comparação de códigos entre planilha e banco (ignora caixa e espaços). */
export function chaveCodigo(codigo: unknown): string {
  return String(codigo ?? '').trim().toUpperCase();
}
