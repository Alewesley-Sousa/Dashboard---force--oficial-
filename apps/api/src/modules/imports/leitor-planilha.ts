import { parse as parseCsv } from 'csv-parse/sync';
import * as XLSX from 'xlsx';
import { badRequest } from '../../shared/errors.js';

export type LinhaCrua = Record<string, string>;

/**
 * Colunas obrigatórias por tipo — usadas para achar a linha de cabeçalho
 * e escolher a aba correta no XLSX.
 */
const COLUNAS_POR_TIPO = {
  ativos: ['Asset ID', 'codigo'],
  'sub-ativos': ['Sub-ativo ID', 'Sub-ativo Id', 'codigo'],
  pneus: ['Pneu ID', 'codigo'],
  eventos: ['Evento ID', 'codigo'],
} as const;

export type TipoPlanilha = keyof typeof COLUNAS_POR_TIPO;

/**
 * Lê CSV ou XLSX e devolve as linhas de UM tipo.
 * Usado pelos endpoints individuais (`/imports/ativos`, etc.).
 */
export function lerPlanilha(
  buffer: Buffer,
  nomeArquivo: string,
  tipo: TipoPlanilha,
): LinhaCrua[] {
  const ext = (nomeArquivo.toLowerCase().split('.').pop() ?? '').trim();
  const colunas = COLUNAS_POR_TIPO[tipo];

  if (ext === 'xlsx' || ext === 'xls') {
    return lerXlsxUmaAba(buffer, colunas);
  }
  return lerCsv(buffer.toString('utf-8'), colunas);
}

/**
 * Lê XLSX ou CSV e devolve TODAS as abas/linhas de uma vez.
 * Usado pelo endpoint `/imports/tudo`.
 *
 * Se uma aba não existir (ex.: FROTA.xlsx só tem ativos), retorna [].
 */
export function extrairTodasAsAbas(
  buffer: Buffer,
  nomeArquivo: string,
): {
  ativos: LinhaCrua[];
  sub_ativos: LinhaCrua[];
  pneus: LinhaCrua[];
  eventos: LinhaCrua[];
} {
  const ext = (nomeArquivo.toLowerCase().split('.').pop() ?? '').trim();

  if (ext === 'xlsx' || ext === 'xls') {
    return extrairXlsx(buffer);
  }

  // CSV: só pode ser 1 tipo por vez. Tenta descobrir qual pelas colunas.
  const csv = buffer.toString('utf-8');
  const matrizBruta = parseCsvSeguro(csv);

  const tipoDetectado = detectarTipoPorCabecalho(matrizBruta);
  const linhas = lerCsv(csv, COLUNAS_POR_TIPO[tipoDetectado]);

  return {
    ativos: tipoDetectado === 'ativos' ? linhas : [],
    sub_ativos: tipoDetectado === 'sub-ativos' ? linhas : [],
    pneus: tipoDetectado === 'pneus' ? linhas : [],
    eventos: tipoDetectado === 'eventos' ? linhas : [],
  };
}

/* ---------- CSV: uma aba ---------- */
function lerCsv(csv: string, colunasObrigatorias: readonly string[]): LinhaCrua[] {
  const matrizBruta = parseCsvSeguro(csv);

  const idxCabecalho = acharLinhaCabecalho(matrizBruta, colunasObrigatorias);
  if (idxCabecalho === -1) {
    throw badRequest(
      `Cabeçalho não encontrado. Esperava alguma destas colunas: ${colunasObrigatorias.join(', ')}`,
    );
  }

  const cabecalho = matrizBruta[idxCabecalho].map((c) => (c ?? '').toString().trim());
  const linhas: LinhaCrua[] = [];

  for (let i = idxCabecalho + 1; i < matrizBruta.length; i++) {
    const linha = matrizBruta[i];
    if (!linha || linha.every((c) => !c || c.toString().trim() === '')) continue;

    const obj: LinhaCrua = {};
    cabecalho.forEach((col, j) => {
      obj[col] = (linha[j] ?? '').toString();
    });
    linhas.push(obj);
  }
  return linhas;
}

/* ---------- XLSX: uma aba (endpoint individual) ---------- */
function lerXlsxUmaAba(buffer: Buffer, colunasObrigatorias: readonly string[]): LinhaCrua[] {
  const wb = lerWorkbook(buffer);

  for (const nomeAba of wb.SheetNames) {
    const sheet = wb.Sheets[nomeAba];
    if (!sheet) continue;

    const matriz = extrairMatrizAba(sheet);
    const idxCabecalho = acharLinhaCabecalho(matriz, colunasObrigatorias);
    if (idxCabecalho === -1) continue;

    return matrizParaObjetos(matriz, idxCabecalho);
  }

  throw badRequest(
    `Nenhuma aba contém as colunas esperadas (${colunasObrigatorias.join(', ')}). ` +
    `Abas disponíveis: ${wb.SheetNames.join(', ')}`,
  );
}

/* ---------- XLSX: todas as abas (/imports/tudo) ---------- */
function extrairXlsx(buffer: Buffer) {
  const wb = lerWorkbook(buffer);

  const resultado = {
    ativos: [] as LinhaCrua[],
    sub_ativos: [] as LinhaCrua[],
    pneus: [] as LinhaCrua[],
    eventos: [] as LinhaCrua[],
  };

  const tipos: TipoPlanilha[] = ['ativos', 'sub-ativos', 'pneus', 'eventos'];
  const chavesResultado: Record<TipoPlanilha, keyof typeof resultado> = {
    ativos: 'ativos',
    'sub-ativos': 'sub_ativos',
    pneus: 'pneus',
    eventos: 'eventos',
  };

  for (const tipo of tipos) {
    const colunas = COLUNAS_POR_TIPO[tipo];
    for (const nomeAba of wb.SheetNames) {
      const sheet = wb.Sheets[nomeAba];
      if (!sheet) continue;

      const matriz = extrairMatrizAba(sheet);
      const idxCabecalho = acharLinhaCabecalho(matriz, colunas);
      if (idxCabecalho === -1) continue;

      resultado[chavesResultado[tipo]] = matrizParaObjetos(matriz, idxCabecalho);
      break;
    }
  }

  return resultado;
}

/* ---------- Helpers de leitura (arquivo inválido vira 400, não 500) ---------- */
function parseCsvSeguro(csv: string): string[][] {
  try {
    return parseCsv(csv, {
      columns: false,
      skip_empty_lines: false,
      trim: true,
      bom: true,
      relax_column_count: true,
      relax_quotes: true,
    });
  } catch {
    throw badRequest('Não foi possível ler o CSV. Verifique o formato do arquivo.');
  }
}

function lerWorkbook(buffer: Buffer): XLSX.WorkBook {
  try {
    return XLSX.read(buffer, { type: 'buffer' });
  } catch {
    throw badRequest('Não foi possível ler a planilha. Envie um .xlsx ou .csv válido.');
  }
}

/* ---------- Helpers ---------- */
function extrairMatrizAba(sheet: XLSX.WorkSheet): string[][] {
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: '',
    blankrows: false,
  }) as string[][];
}

function matrizParaObjetos(matriz: string[][], idxCabecalho: number): LinhaCrua[] {
  const cabecalho = matriz[idxCabecalho].map((c) => (c ?? '').toString().trim());
  const linhas: LinhaCrua[] = [];

  for (let i = idxCabecalho + 1; i < matriz.length; i++) {
    const linha = matriz[i];
    if (!linha || linha.every((c) => !c || c.toString().trim() === '')) continue;

    const obj: LinhaCrua = {};
    cabecalho.forEach((col, j) => {
      obj[col] = (linha[j] ?? '').toString();
    });
    linhas.push(obj);
  }
  return linhas;
}

function acharLinhaCabecalho(
  matriz: string[][],
  colunasObrigatorias: readonly string[],
): number {
  const alvo = colunasObrigatorias.map((c) => c.toLowerCase());
  const limite = Math.min(matriz.length, 20);

  for (let i = 0; i < limite; i++) {
    const linha = matriz[i];
    if (!linha) continue;

    const celulas = linha.map((c) => (c ?? '').toString().toLowerCase().trim());
    if (alvo.some((col) => celulas.includes(col))) return i;
  }
  return -1;
}

function detectarTipoPorCabecalho(matriz: string[][]): TipoPlanilha {
  const tipos: TipoPlanilha[] = ['ativos', 'sub-ativos', 'pneus', 'eventos'];
  for (const tipo of tipos) {
    if (acharLinhaCabecalho(matriz, COLUNAS_POR_TIPO[tipo]) !== -1) return tipo;
  }
  throw badRequest(
    'Não foi possível detectar o tipo do CSV. Esperava uma das colunas: ' +
    'Asset ID, Sub-ativo ID, Pneu ID ou Evento ID.',
  );
}