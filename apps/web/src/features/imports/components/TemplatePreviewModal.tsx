import { useState } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  Table,
  Info,
  AlertCircle,
  ChevronDown,
  Copy,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import type { TemplateImportacao } from '../lib/templates';
import { baixarTemplateXlsx, baixarTemplateCsv } from '../lib/exportarXlsx';
import { cn } from '@/lib/utils';

type Props = {
  template: TemplateImportacao | null;
  aberto: boolean;
  onFechar: () => void;
};

/* ============================================================
   HELPERS
   ============================================================ */

function colunaLetra(index: number): string {
  let resultado = '';
  let n = index;
  while (n >= 0) {
    resultado = String.fromCharCode(65 + (n % 26)) + resultado;
    n = Math.floor(n / 26) - 1;
  }
  return resultado;
}

function copiarCabecalhoDe(tmpl: TemplateImportacao, setCopiado: (v: boolean) => void) {
  const cabecalho = tmpl.colunas.map((c) => c.label).join('\t');
  navigator.clipboard.writeText(cabecalho);
  setCopiado(true);
  toast.success('Cabeçalho copiado (separado por TAB)');
  setTimeout(() => setCopiado(false), 2000);
}

function baixarXlsx(tmpl: TemplateImportacao) {
  baixarTemplateXlsx(tmpl);
  toast.success(`${tmpl.nomeArquivo} baixado`);
}

function baixarCsv(tmpl: TemplateImportacao) {
  baixarTemplateCsv(tmpl);
  toast.success(`${tmpl.nomeArquivo.replace('.xlsx', '.csv')} baixado`);
}

/* ============================================================
   CÉLULA ESTILO EXCEL
   ============================================================ */

function CelulaExcel({
  valor,
  ehCabecalho,
  selecionada,
  onClick,
  colunaIndex,
  linhaIndex,
}: {
  valor: string;
  ehCabecalho: boolean;
  selecionada: boolean;
  onClick: () => void;
  colunaIndex: number;
  linhaIndex: number;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative flex h-8 min-w-0 items-center border-b border-r border-border-sub px-2 text-[0.6875rem] transition-colors',
        ehCabecalho
          ? 'bg-subcard font-bold text-text'
          : 'bg-card text-text-sec hover:bg-accent/[0.04]',
        selecionada &&
          !ehCabecalho &&
          'ring-2 ring-accent ring-offset-[-1px] bg-accent/[0.08]',
      )}
      data-col={colunaIndex}
      data-row={linhaIndex}
    >
      <span className="truncate">{valor || '—'}</span>
      {selecionada && (
        <div className="absolute -bottom-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-text px-2 py-1 text-[0.5625rem] font-medium text-white shadow-lg">
          {colunaLetra(colunaIndex)}
          {linhaIndex + 1}
        </div>
      )}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function TemplatePreviewModal({ template, aberto, onFechar }: Props) {
  const [celulaSelecionada, setCelulaSelecionada] = useState<{
    col: number;
    row: number;
  } | null>(null);
  const [mostrarObs, setMostrarObs] = useState(true);
  const [copiado, setCopiado] = useState(false);

  if (!template) return null;

  return (
    <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-5xl">
      {/* ============================================================
          HEADER
         ============================================================ */}
      <div className="flex items-start justify-between border-b border-border bg-gradient-to-r from-accent/5 to-transparent px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#217346]/15 text-[#217346]">
            <FileSpreadsheet size={22} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-text">
                Template: {template.nome}
              </h2>
              <span className="rounded bg-[#217346]/15 px-2 py-0.5 font-mono text-[0.625rem] font-bold text-[#217346]">
                {template.nomeArquivo}
              </span>
            </div>
            <p className="mt-1 text-[0.71875rem] text-text-sec">{template.descricao}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onFechar}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
          aria-label="Fechar"
        >
          <X size={16} />
        </button>
      </div>

      {/* ============================================================
          INFO BAR
         ============================================================ */}
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-subcard px-5 py-2 text-[0.65625rem] text-text-ter">
        <span className="flex items-center gap-1">
          <Table size={10} />
          <strong className="text-text-sec">{template.colunas.length}</strong> colunas
        </span>
        <span className="flex items-center gap-1">
          <FileSpreadsheet size={10} />
          <strong className="text-text-sec">{template.linhas.length}</strong> linhas de exemplo
        </span>
        <span className="flex items-center gap-1">
          <Info size={10} />
          Aba: <strong className="text-text-sec">{template.aba}</strong>
        </span>
        <span className="ml-auto flex items-center gap-1 text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Prévia do Excel
        </span>
      </div>

      {/* ============================================================
          CORPO: GRID ESTILO EXCEL
         ============================================================ */}
      <div className="flex-1 overflow-hidden p-4">
        {/* Barra de controles */}
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
              Cabeçalho · clique numa célula para ver a referência
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => copiarCabecalhoDe(template, setCopiado)}
              className="flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[0.65625rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent"
              title="Copiar cabeçalho (TAB)"
            >
              {copiado ? <Check size={10} className="text-a" /> : <Copy size={10} />}
              Copiar cabeçalho
            </button>
            <button
              type="button"
              onClick={() => baixarCsv(template)}
              className="flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[0.65625rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent"
              title="Baixar como CSV"
            >
              <Download size={10} />
              CSV
            </button>
          </div>
        </div>

        {/* Grid Excel */}
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
          <div className="max-h-[400px] overflow-auto">
            <div className="inline-block min-w-full">
              {/* Cabeçalho de letras A, B, C... */}
              <div className="flex border-b-2 border-border bg-[#217346]/5">
                <div className="flex h-7 w-10 shrink-0 items-center justify-center border-r border-border-sub bg-subcard text-[0.625rem] font-bold text-text-ter">
                  #
                </div>
                {template.colunas.map((col, i) => (
                  <div
                    key={col.chave}
                    className="flex h-7 shrink-0 items-center justify-center border-r border-border-sub bg-subcard text-[0.625rem] font-bold text-text-ter"
                    style={{
                      width: `${col.largura ?? 100}px`,
                      minWidth: `${col.largura ?? 100}px`,
                    }}
                  >
                    {colunaLetra(i)}
                  </div>
                ))}
              </div>

              {/* Cabeçalho de labels */}
              <div className="flex border-b border-border bg-subcard">
                <div className="flex h-8 w-10 shrink-0 items-center justify-center border-r border-border-sub bg-subcard text-[0.625rem] text-text-ter">
                  1
                </div>
                {template.colunas.map((col) => (
                  <div
                    key={col.chave}
                    className="flex h-8 shrink-0 items-center gap-1 border-r border-border-sub px-2 text-[0.65625rem] font-bold text-text"
                    style={{
                      width: `${col.largura ?? 100}px`,
                      minWidth: `${col.largura ?? 100}px`,
                    }}
                    title={col.ajuda}
                  >
                    <span className="truncate">{col.label}</span>
                    {col.obrigatorio && (
                      <span className="text-[0.5rem] text-d" title="Obrigatório">
                        *
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Linhas de dados */}
              {template.linhas.map((linha, rowIndex) => (
                <div
                  key={rowIndex}
                  className="flex border-b border-border-sub last:border-b-0"
                >
                  <div className="flex h-8 w-10 shrink-0 items-center justify-center border-r border-border-sub bg-subcard text-[0.625rem] text-text-ter">
                    {rowIndex + 2}
                  </div>
                  {template.colunas.map((col, colIndex) => {
                    const selecionada =
                      celulaSelecionada?.col === colIndex &&
                      celulaSelecionada?.row === rowIndex;
                    return (
                      <div
                        key={col.chave}
                        className="shrink-0"
                        style={{
                          width: `${col.largura ?? 100}px`,
                          minWidth: `${col.largura ?? 100}px`,
                        }}
                      >
                        <CelulaExcel
                          valor={linha[col.chave] ?? ''}
                          ehCabecalho={false}
                          selecionada={selecionada}
                          onClick={() =>
                            setCelulaSelecionada({ col: colIndex, row: rowIndex })
                          }
                          colunaIndex={colIndex}
                          linhaIndex={rowIndex}
                        />
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Legenda */}
        <div className="mt-2 flex items-center gap-3 text-[0.625rem] text-text-ter">
          <span className="flex items-center gap-1">
            <span className="text-d">*</span>
            Campo obrigatório
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded bg-[#217346]/20" />
            Cabeçalho (não apagar)
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded bg-accent/20" />
            Célula selecionada
          </span>
        </div>

        {/* Observações colapsáveis */}
        {template.observacoes.length > 0 && (
          <div className="mt-3 overflow-hidden rounded-lg border border-c/30 bg-c/[0.03]">
            <button
              type="button"
              onClick={() => setMostrarObs((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-c/[0.06]"
            >
              <div className="flex items-center gap-1.5">
                <AlertCircle size={12} className="text-[#8F6D2E]" />
                <span className="text-[0.65625rem] font-bold uppercase tracking-[0.06em] text-[#8F6D2E]">
                  Regras de importação ({template.observacoes.length})
                </span>
              </div>
              <ChevronDown
                size={12}
                className={cn(
                  'text-[#8F6D2E] transition-transform',
                  mostrarObs && 'rotate-180',
                )}
              />
            </button>
            {mostrarObs && (
              <ul className="flex flex-col gap-1 border-t border-c/20 bg-card px-4 py-2">
                {template.observacoes.map((obs, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-1.5 text-[0.6875rem] leading-relaxed text-text-sec"
                  >
                    <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[#B89040]" />
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* ============================================================
          FOOTER
         ============================================================ */}
      <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-3">
        <div className="flex items-center gap-2 text-[0.65625rem] text-text-ter">
          <Info size={11} />
          O arquivo baixado está no formato do Excel (.xlsx)
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onFechar}
            className="rounded border border-border bg-card px-3 py-1.5 text-[0.71875rem] font-semibold text-text-sec transition hover:bg-hover"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => baixarXlsx(template)}
            className="flex items-center gap-1.5 rounded bg-[#217346] px-3 py-1.5 text-[0.71875rem] font-semibold text-white shadow-sm transition hover:bg-[#185c37]"
          >
            <Download size={12} />
            Baixar .xlsx
          </button>
        </div>
      </div>
    </AnimatedModal>
  );
}