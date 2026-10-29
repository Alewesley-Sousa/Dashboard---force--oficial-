import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

/* ============================================================
   TIPOS DE RESPOSTA (vindos do backend)
   ============================================================ */

export type ResumoEntidade = {
  criados: number;
  atualizados: number;
  ignorados: number;
  erros: Array<{ linha: number; codigo?: string; erro: string }>;
};

export type ResumoImportTudo = {
  ativos: ResumoEntidade;
  sub_ativos: ResumoEntidade;
  pneus: ResumoEntidade;
  eventos: ResumoEntidade;
  resumo_geral: {
    total_criados: number;
    total_atualizados: number;
    total_ignorados: number;
    total_erros: number;
  };
};

export type ResumoImportIndividual = ResumoEntidade;

export type TipoImport = 'tudo' | 'ativos' | 'sub-ativos' | 'pneus' | 'eventos';

/* ============================================================
   HOOK: importar arquivo (usa /imports/tudo ou /imports/{tipo})
   ============================================================ */

export function useImportar() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      tipo,
      arquivo,
    }: {
      tipo: TipoImport;
      arquivo: File;
    }) => {
      const formData = new FormData();
      formData.append('file', arquivo);

      const endpoint = tipo === 'tudo' ? '/imports/tudo' : `/imports/${tipo}`;

      const resultado = await apiFetch<
        ResumoImportTudo | ResumoImportIndividual
      >(endpoint, {
        method: 'POST',
        body: formData,
      });

      return resultado;
    },
    onSuccess: () => {
      // Invalida tudo para o dashboard/ativos/imports refletirem os novos dados
      qc.invalidateQueries();
    },
  });
}

/* ============================================================
   TIPO DO HISTÓRICO (sessão)
   ============================================================ */

export type ItemHistorico = {
  id: string;
  data: Date;
  tipo: TipoImport;
  arquivo: string;
  tamanho: number;
  resultado: ResumoImportTudo | ResumoImportIndividual;
  sucesso: boolean;
  tempoMs: number;
};

/* ============================================================
   HELPERS DE FORMATAÇÃO
   ============================================================ */

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatarDataHora(d: Date): string {
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function ehImportTudo(
  r: ResumoImportTudo | ResumoImportIndividual,
): r is ResumoImportTudo {
  return typeof r === 'object' && r !== null && 'resumo_geral' in r;
}