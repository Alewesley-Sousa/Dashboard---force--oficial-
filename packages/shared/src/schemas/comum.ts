import { z } from 'zod';

/** Texto opcional → '-' quando vazio. Trim + null-safe. */
export const textoOpcional = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((v) => {
    const t = (v ?? '').toString().trim();
    return t === '' ? '-' : t;
  });

/** Inteiro opcional → null quando vazio. Aceita '2022', '2022.0'. */
export const inteiroOpcional = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined) return null;
    const s = v.toString().trim().replace(/\.0$/, '');
    if (s === '' || s === '-') return null;
    const n = Number(s);
    return Number.isFinite(n) ? Math.trunc(n) : null;
  });

/** Enum opcional de classe; vazio → 'ND'. */
export const classeOpcional = z
  .union([z.enum(['A', 'B', 'C', 'D', 'ND']), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    const t = (v ?? '').toString().trim().toUpperCase();
    if (t === 'A' || t === 'B' || t === 'C' || t === 'D' || t === 'ND' || t === 'N/D') {
      return t === 'N/D' ? 'ND' : t;
    }
    return 'ND';
  });

/**
 * Booleano opcional. Aceita:
 *  - true/false nativos
 *  - "Sim", "S", "TRUE", "1", "verdadeiro" → true
 *  - "Não", "Nao", "N", "FALSE", "0", "falso" → false
 *  - vazio / undefined / "-" → defaultTrue (padrão true)
 */
export const booleanoOpcional = (defaultTrue = true) =>
  z
    .union([z.boolean(), z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (typeof v === 'boolean') return v;
      if (typeof v === 'number') return v !== 0;
      const t = (v ?? '').toString().trim().toLowerCase();
      if (t === '') return defaultTrue;
      if (['sim', 's', 'true', '1', 'verdadeiro', 'yes', 'y'].includes(t)) return true;
      if (['não', 'nao', 'n', 'false', '0', 'falso', 'no'].includes(t)) return false;
      return defaultTrue;
    });

/**
 * Mapa de aliases: nomes de coluna "amigáveis" do Excel → nomes canônicos do schema.
 * Usado pelo import para normalizar o CSV/Excel antes do Zod validar.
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