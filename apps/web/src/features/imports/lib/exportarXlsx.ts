import * as XLSX from 'xlsx';
import type { TemplateImportacao } from './templates';

/**
 * Gera e baixa um arquivo .xlsx a partir de um template.
 * - Cria uma aba com o nome do template
 * - Cabeçalho com os `labels` das colunas
 * - Linhas de exemplo
 * - Ajusta a largura das colunas
 */
export function baixarTemplateXlsx(template: TemplateImportacao) {
  const workbook = XLSX.utils.book_new();

  // Cabeçalho: array de labels
  const cabecalho = template.colunas.map((c) => c.label);

  // Linhas: array de arrays com os valores na ordem das colunas
  const linhas = template.linhas.map((linha) =>
    template.colunas.map((col) => linha[col.chave] ?? ''),
  );

  // Matriz completa (cabeçalho + linhas)
  const matriz = [cabecalho, ...linhas];

  const worksheet = XLSX.utils.aoa_to_sheet(matriz);

  // Ajustar largura das colunas
  worksheet['!cols'] = template.colunas.map((c) => ({
    wch: c.largura ? Math.round(c.largura / 7) : 15,
  }));

  XLSX.utils.book_append_sheet(workbook, worksheet, template.aba);

  // Gera o arquivo e força download
  XLSX.writeFile(workbook, template.nomeArquivo);
}

/**
 * Baixa o template como CSV também (backup, para quem prefere).
 */
export function baixarTemplateCsv(template: TemplateImportacao) {
  const cabecalho = template.colunas.map((c) => c.label).join(',');
  const linhas = template.linhas.map((linha) =>
    template.colunas
      .map((col) => {
        const v = linha[col.chave] ?? '';
        // Escapar vírgulas e aspas
        if (v.includes(',') || v.includes('"')) {
          return `"${v.replace(/"/g, '""')}"`;
        }
        return v;
      })
      .join(','),
  );

  const conteudo = [cabecalho, ...linhas].join('\n');
  const blob = new Blob(['\ufeff' + conteudo], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = template.nomeArquivo.replace('.xlsx', '.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}