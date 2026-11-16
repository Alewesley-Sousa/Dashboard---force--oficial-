import {
  FileSpreadsheet,
  File,
  FileText,
} from 'lucide-react';

/* ============================================================
   CONSTANTES
   ============================================================ */

export const EXTENSOES_VALIDAS = ['.xlsx', '.xls', '.csv'];
export const TAMANHO_MAX = 20 * 1024 * 1024;

/* ============================================================
   HELPERS
   ============================================================ */

export function tipoDoArquivo(nome: string): {
  ext: string;
  label: string;
  cor: string;
  bgCor: string;
  icone: typeof FileSpreadsheet;
} {
  const ext = (nome.split('.').pop() ?? '').toLowerCase();
  switch (ext) {
    case 'xlsx':
      return {
        ext: 'xlsx',
        label: 'Excel',
        cor: 'text-[#217346]',
        bgCor: 'bg-[#217346]/12',
        icone: FileSpreadsheet,
      };
    case 'xls':
      return {
        ext: 'xls',
        label: 'Excel (legado)',
        cor: 'text-[#185c37]',
        bgCor: 'bg-[#185c37]/12',
        icone: FileSpreadsheet,
      };
    case 'csv':
      return {
        ext: 'csv',
        label: 'CSV',
        cor: 'text-text-sec',
        bgCor: 'bg-subcard',
        icone: FileText,
      };
    default:
      return {
        ext: ext || '?',
        label: 'Desconhecido',
        cor: 'text-text-sec',
        bgCor: 'bg-subcard',
        icone: File,
      };
  }
}
