import { AlertCircle, ChevronRight, Clock, Download, FileSpreadsheet, Info } from 'lucide-react';
import { toast } from 'sonner';
import { TEMPLATES, type TemplateImportacao } from '../lib/templates';
import { baixarTemplateXlsx } from '../lib/exportarXlsx';

/** Coluna lateral da tela Importar: modelos de planilha para baixar e instruções. */
export function PainelTemplates({ onVerTemplate }: { onVerTemplate: (t: TemplateImportacao) => void }) {
  return (
        <div className="flex flex-col gap-4">
            {/* Templates */}
            <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                        <FileSpreadsheet size={12} className="text-[#217346]" />
                        <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                            Templates prontos
                        </span>
                    </div>
                    <span className="text-[0.5625rem] text-text-ter">
                        {TEMPLATES.length} modelos
                    </span>
                </div>

                <p className="mb-2 text-[0.65625rem] leading-snug text-text-ter">
                    Baixe um modelo pronto, preencha com seus dados e importe.
                    Formato <strong className="text-text-sec">.xlsx</strong> (Excel).
                </p>

                <div className="flex flex-col gap-1.5">
                    {TEMPLATES.map((t) => (
                        <div
                            key={t.id}
                            className="group flex items-center gap-2 rounded-lg border border-border-sub bg-subcard p-2 transition hover:border-[#217346]/40 hover:bg-[#217346]/[0.03]"
                        >
                            <button
                                type="button"
                                onClick={() => onVerTemplate(t)}
                                className="flex flex-1 items-center gap-2 text-left"
                            >
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#217346]/15 text-[#217346]">
                                    <FileSpreadsheet size={12} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="block truncate text-[0.71875rem] font-semibold text-text">
                                        {t.nome}
                                    </span>
                                    <span className="block truncate text-[0.59375rem] text-text-ter">
                                        {t.colunas.length} colunas · {t.linhas.length} exemplos
                                    </span>
                                </div>
                            </button>
                            <button
                                type="button"
                                onClick={() => onVerTemplate(t)}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-ter opacity-0 transition hover:bg-accent/10 hover:text-accent group-hover:opacity-100"
                                title="Ver detalhes do template"
                            >
                                <ChevronRight size={12} />
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    baixarTemplateXlsx(t);
                                    toast.success(`${t.nomeArquivo} baixado`);
                                }}
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-ter transition hover:bg-[#217346]/15 hover:text-[#217346]"
                                title="Baixar .xlsx"
                            >
                                <Download size={11} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Instruções */}
            <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
                <div className="mb-2 flex items-center gap-1.5">
                    <AlertCircle size={12} className="text-accent" />
                    <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                        Antes de importar
                    </span>
                </div>

                <ul className="flex flex-col gap-2 text-[0.65625rem] leading-relaxed text-text-sec">
                    <li className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent" />
                        <span>
                            A planilha precisa ter os cabeçalhos corretos. Use um
                            template como base.
                        </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent" />
                        <span>
                            Registros com{' '}
                            <strong className="text-text">código já existente</strong> são
                            atualizados (upsert).
                        </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent" />
                        <span>
                            Campos vazios viram{' '}
                            <code className="rounded bg-subcard px-1 font-mono text-[0.59375rem]">-</code>{' '}
                            ou{' '}
                            <code className="rounded bg-subcard px-1 font-mono text-[0.59375rem]">null</code>.
                        </span>
                    </li>
                    <li className="flex items-start gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-accent" />
                        <span>
                            Linhas com erro aparecem no relatório. O resto é importado
                            normalmente.
                        </span>
                    </li>
                </ul>

                <div className="mt-3 flex items-center gap-1.5 rounded border border-a/25 bg-a/[0.04] px-2 py-1.5">
                    <Clock size={10} className="shrink-0 text-[#376F51]" />
                    <span className="text-[0.59375rem] text-[#376F51]">
                        A importação roda em transação — nada é parcial
                    </span>
                </div>
            </div>

            {/* Ajuda */}
            <div className="flex items-center gap-2 rounded-xl border border-border bg-subcard p-2.5">
                <Info size={12} className="shrink-0 text-text-ter" />
                <div className="flex flex-col">
                    <span className="text-[0.625rem] font-semibold text-text">
                        Precisa de ajuda?
                    </span>
                    <span className="text-[0.59375rem] text-text-ter">
                        Abra o template para ver exemplos e regras
                    </span>
                </div>
            </div>
        </div>
  );
}
