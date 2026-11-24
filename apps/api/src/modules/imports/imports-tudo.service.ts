import {
  importarAtivosDeLinhas,
  importarSubAtivosDeLinhas,
  importarPneusDeLinhas,
  importarEventosDeLinhas,
  type ResumoImport,
} from './imports.service.js';
import { db } from '@force/db/client';
import { extrairTodasAsAbas } from './leitor-planilha.js';
import type { OrigemSync } from '../sincronizacao/rigidez.js';

export type ResumoImportTudo = {
  ativos: ResumoImport;
  sub_ativos: ResumoImport;
  pneus: ResumoImport;
  eventos: ResumoImport;
  resumo_geral: {
    total_criados: number;
    total_atualizados: number;
    total_ignorados: number;
    total_erros: number;
  };
};

/**
 * Importa tudo em uma única chamada.
 *
 * Ordem importa: ativos primeiro (para satisfazer FKs de sub-ativos e pneus),
 * depois sub-ativos e pneus, e por último eventos.
 *
 * Se a planilha não tiver alguma aba (ex.: FROTA.xlsx só tem ativos),
 * aquele bloco fica zerado e não bloqueia os outros.
 */
export function importarTudo(
  buffer: Buffer,
  nomeArquivo: string,
  origem: OrigemSync = 'manual',
): ResumoImportTudo {
  const abas = extrairTodasAsAbas(buffer, nomeArquivo);

  // Uma transação para as quatro abas: se algo inesperado falhar no meio,
  // nada fica pela metade.
  const { ativos, subAtivos, pneus, eventos } = db.transaction(() => ({
    ativos: importarAtivosDeLinhas(abas.ativos, origem),
    subAtivos: importarSubAtivosDeLinhas(abas.sub_ativos, origem),
    pneus: importarPneusDeLinhas(abas.pneus, origem),
    eventos: importarEventosDeLinhas(abas.eventos),
  }));

  const resumo_geral = {
    total_criados:
      ativos.criados + subAtivos.criados + pneus.criados + eventos.criados,
    total_atualizados:
      ativos.atualizados +
      subAtivos.atualizados +
      pneus.atualizados +
      eventos.atualizados,
    total_ignorados:
      ativos.ignorados +
      subAtivos.ignorados +
      pneus.ignorados +
      eventos.ignorados,
    total_erros:
      ativos.erros.length +
      subAtivos.erros.length +
      pneus.erros.length +
      eventos.erros.length,
  };

  return {
    ativos,
    sub_ativos: subAtivos,
    pneus,
    eventos,
    resumo_geral,
  };
}