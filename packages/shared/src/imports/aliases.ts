/**
 * @module @force/shared/imports/aliases
 *
 * Aliases de colunas de planilha (CSV/Excel) → nomes canônicos do schema.
 *
 * O Excel não tem nomes de coluna padronizados — a mesma coluna pode vir
 * como `'Asset ID'`, `'Ativo'`, `'Codigo'`. Este módulo centraliza o mapa
 * para que o import funcione sem exigir planilha perfeita.
 *
 * **Fluxo típico:**
 *
 * 1. `lerPlanilha()` retorna `Record<string, unknown>[]` com nomes originais.
 * 2. `normalizarLinha(linha, 'ativo')` traduz os nomes via `ALIASES`.
 * 3. O Zod do schema (`AtivoImportSchema`, etc.) valida a linha normalizada.
 *
 * @example
 * ```ts
 * import { normalizarLinha } from '@force/shared';
 *
 * const linha = { 'Asset ID': 'VP0001', 'Placa': 'ABC-1234' };
 * const normalizada = normalizarLinha(linha, 'ativo');
 * // → { codigo: 'VP0001', placa: 'ABC-1234' }
 * ```
 */

/**
 * Mapa de aliases por entidade.
 *
 * Chaves de primeiro nível: `'ativo' | 'sub_ativo' | 'pneu' | 'evento'`.
 * Chaves internas: nome da coluna na planilha (case-sensitive).
 * Valores: nome canônico no schema.
 *
 * Se a planilha mudar de formato, adicione o novo nome aqui — os schemas
 * e o backend não precisam mudar.
 */
export const ALIASES: Record<string, Record<string, string>> = {
  ativo: {
    'Asset ID': 'codigo',
    'Placa': 'placa',
    'Contrato': 'contrato',
    'Chassi': 'chassi',
    'Tipo de Ativo': 'tipo',
    'Marca': 'marca',
    'Modelo': 'modelo',
    'Ano': 'ano',
    'Titular': 'titular',
    'Status': 'status',
    'Classe': 'classe',
    'Pendências Abertas': 'pendencias_abertas',
    'Pendencias Abertas': 'pendencias_abertas',
    'Link Checklist': 'link_checklist',
    'Disponível': 'disponivel',
    'Disponivel': 'disponivel',
  },
  sub_ativo: {
    'Sub-ativo ID': 'codigo',
    'Sub-ativo Id': 'codigo',
    'Tipo de Sub-ativo': 'tipo',
    'Ativo Pai (Asset ID)': 'ativo_pai',
    'Número de Série': 'numero_serie',
    'Numero de Serie': 'numero_serie',
    'Marca': 'marca',
    'Modelo': 'modelo',
    'Status': 'status',
    'Observações/Localização': 'observacoes',
    'Observacoes/Localizacao': 'observacoes',
    'Disponível': 'disponivel',
    'Disponivel': 'disponivel',
  },
  pneu: {
    'Pneu ID': 'codigo',
    'Ativo Pai Atual': 'ativo_pai',
    'Posição Atual': 'posicao',
    'Posicao Atual': 'posicao',
    'Marca': 'marca',
    'Medida': 'medida',
    'DOT': 'dot',
    'Sulco Atual (mm)': 'sulco_atual',
    'Data Instalação Atual': 'data_instalacao',
    'Km Instalação Atual': 'km_instalacao',
    'Observações': 'observacoes',
    'Observacoes': 'observacoes',
  },
  evento: {
    'Evento ID': 'codigo',
    'Data': 'data_evento',
    'Ativo (Asset ID)': 'ativo',
    'Sub-ativo ID': 'sub_ativo',
    'Tipo de Evento': 'tipo',
    'Descrição': 'descricao',
    'Diagnóstico Técnico': 'diagnostico',
    'Classe no Momento (A/B/C/D)': 'classe_momento',
    'Recomendação': 'recomendacao',
    'Prazo': 'prazo',
    'Responsável Provável': 'responsavel',
    'Status': 'status',
    'Validado por': 'validado_por',
    'Evidência (link)': 'evidencia_link',
    'Observações': 'observacoes',
  },
};

/**
 * Normaliza uma linha de planilha traduzindo os nomes de coluna.
 *
 * - Remove espaços em volta do nome da coluna (`trim`).
 * - Aplica o alias se existir; senão, mantém o nome original.
 * - **Não valida tipos** — apenas traduz nomes. Validação fica no Zod.
 *
 * @param linha - Objeto `{ [nomeColunaExcel]: valor }`.
 * @param tipo  - Entidade da planilha, usada pra escolher o mapa de aliases.
 * @returns Objeto `{ [nomeCanonico]: valor }`, pronto pro Zod validar.
 */
export function normalizarLinha(
  linha: Record<string, unknown>,
  tipo: keyof typeof ALIASES,
): Record<string, unknown> {
  const mapa = ALIASES[tipo] ?? {};
  const out: Record<string, unknown> = {};

  for (const [chave, valor] of Object.entries(linha)) {
    const chaveLimpa = chave.trim();
    const chaveCanonica = mapa[chaveLimpa] ?? chaveLimpa;
    out[chaveCanonica] = valor;
  }

  return out;
}
/**
 * Linha "só com ID": tem o código preenchido e todo o resto vazio (ou "-").
 * As planilhas trazem vários IDs pré-preenchidos para uso futuro; essas
 * linhas não devem virar cadastro.
 */
export function linhaSoComCodigo(normalizada: Record<string, unknown>): boolean {
  const vazio = (v: unknown) => {
    const t = v === null || v === undefined ? '' : String(v).trim();
    return t === '' || t === '-';
  };
  if (vazio(normalizada.codigo)) return false;
  return Object.entries(normalizada).every(([chave, valor]) => chave === 'codigo' || vazio(valor));
}
