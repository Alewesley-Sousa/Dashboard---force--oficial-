import { useState } from 'react';
import {
    Upload,
    Loader2,
    AlertCircle,
    FileSpreadsheet,
    Download,
    Info,
    CheckCircle2,
    Sparkles,
    Package,
    Box,
    CircleDot,
    FileText,
    Layers,
    ChevronRight,
    Zap,
    Shield,
    Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { DropZone } from '../components/DropZone';
import { SincronizarGoogle } from '../components/SincronizarGoogle';
import { ResumoImport } from '../components/ResumoImport';
import { HistoricoImports } from '../components/HistoricoImports';
import { TemplatePreviewModal } from '../components/TemplatePreviewModal';
import { SeletorTipoImportacao } from '../components/SeletorTipoImportacao';
import {
    useImportar,
    ehImportTudo,
    formatarTamanho,
    type TipoImport,
    type ItemHistorico,
} from '../hooks/useImportar';
import { TEMPLATES, type TemplateImportacao } from '../lib/templates';
import { baixarTemplateXlsx } from '../lib/exportarXlsx';
import { cn } from '@/lib/utils';

/* ============================================================
   CONFIGURAÇÃO DE TIPOS DE IMPORTAÇÃO
   ============================================================ */

type OpcaoTipo = {
    id: TipoImport;
    label: string;
    descricao: string;
    icone: typeof Layers;
    cor: string;
    bg: string;
};

const TIPOS: OpcaoTipo[] = [
    {
        id: 'tudo',
        label: 'Tudo',
        descricao: 'Ativos, sub-ativos, pneus e eventos',
        icone: Layers,
        cor: 'text-accent',
        bg: 'bg-accent/10',
    },
    {
        id: 'ativos',
        label: 'Ativos',
        descricao: 'Aba "Ativos" da planilha',
        icone: Package,
        cor: 'text-accent',
        bg: 'bg-accent/10',
    },
    {
        id: 'sub-ativos',
        label: 'Sub-ativos',
        descricao: 'Aba "Sub-ativos"',
        icone: Box,
        cor: 'text-[#04B2D9]',
        bg: 'bg-[#04B2D9]/10',
    },
    {
        id: 'pneus',
        label: 'Pneus',
        descricao: 'Aba "Pneu"',
        icone: CircleDot,
        cor: 'text-[#B89040]',
        bg: 'bg-c/10',
    },
    {
        id: 'eventos',
        label: 'Eventos',
        descricao: 'Aba "Eventos"',
        icone: FileText,
        cor: 'text-[#8F6D2E]',
        bg: 'bg-c/10',
    },
];

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function ImportarPage() {
    const [arquivo, setArquivo] = useState<File | null>(null);
    const [tipo, setTipo] = useState<TipoImport>('tudo');
    const [historico, setHistorico] = useState<ItemHistorico[]>([]);
    const [mostrarResultado, setMostrarResultado] = useState<ItemHistorico | null>(
        null,
    );
    const [templateAberto, setTemplateAberto] =
        useState<TemplateImportacao | null>(null);

    const importar = useImportar();

    async function handleImportar() {
        if (!arquivo) {
            toast.error('Selecione um arquivo primeiro');
            return;
        }

        const inicio = Date.now();
        setMostrarResultado(null);

        try {
            const resultado = await importar.mutateAsync({ tipo, arquivo });
            const tempoMs = Date.now() - inicio;

            const sucesso = (() => {
                if (ehImportTudo(resultado)) {
                    return resultado.resumo_geral.total_erros === 0;
                }
                return resultado.erros.length === 0;
            })();

            const item: ItemHistorico = {
                id: `${Date.now()}-${Math.random()}`,
                data: new Date(),
                tipo,
                arquivo: arquivo.name,
                tamanho: arquivo.size,
                resultado,
                sucesso,
                tempoMs,
            };

            setMostrarResultado(item);
            setHistorico((h) => [item, ...h]);

            if (sucesso) {
                toast.success('Importação concluída com sucesso');
            } else {
                toast.warning('Importação concluída com erros — veja o relatório');
            }

            setArquivo(null);
        } catch (err) {
            const msg =
                err instanceof Error ? err.message : 'Erro ao importar arquivo';
            toast.error(msg);

            const item: ItemHistorico = {
                id: `${Date.now()}-${Math.random()}`,
                data: new Date(),
                tipo,
                arquivo: arquivo.name,
                tamanho: arquivo.size,
                resultado: {
                    criados: 0,
                    atualizados: 0,
                    ignorados: 0,
                    erros: [{ linha: 0, erro: msg }],
                },
                sucesso: false,
                tempoMs: Date.now() - inicio,
            };
            setMostrarResultado(item);
            setHistorico((h) => [item, ...h]);
        }
    }

    const tipoSelecionado = TIPOS.find((t) => t.id === tipo);

    return (
        <div className="space-y-5">
            {/* ============================================================
          HEADER
         ============================================================ */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                            <Upload size={20} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-text">
                                Importar planilha
                            </h1>
                            <p className="text-[0.71875rem] text-text-sec">
                                Suba um arquivo Excel (.xlsx) ou CSV para popular o sistema
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[0.65625rem] text-text-sec">
                    <Shield size={11} className="text-accent" />
                    <span>
                        Operação transacional · você pode reimportar sem duplicar
                    </span>
                </div>
            </div>

            {/* ============================================================
          GRID PRINCIPAL: upload + templates
         ============================================================ */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
                {/* ============ COLUNA ESQUERDA: UPLOAD ============ */}
                <div className="flex flex-col gap-4">
                    {/* Sincronização automática (Google Sheets); o envio manual abaixo segue como alternativa */}
                    <SincronizarGoogle
                        desabilitado={importar.isPending}
                        onResultado={(item) => {
                            setMostrarResultado(item);
                            setHistorico((h) => [item, ...h]);
                        }}
                    />

                    {/* Card de upload */}
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="mb-3 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-accent/10 text-[0.6875rem] font-bold text-accent">
                                    1
                                </div>
                                <span className="text-[0.65625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                                    Selecione o arquivo
                                </span>
                            </div>
                            <span className="text-[0.59375rem] text-text-ter">
                                Formatos: .xlsx, .xls, .csv
                            </span>
                        </div>

                        <DropZone
                            arquivo={arquivo}
                            onChange={setArquivo}
                            disabled={importar.isPending}
                        />
                    </div>

                    {/* Card de escolha — usa o novo seletor */}
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <SeletorTipoImportacao
                            tipo={tipo}
                            onChange={setTipo}
                            disabled={importar.isPending}
                            onVerTemplate={(t) => setTemplateAberto(t)}
                            templates={TEMPLATES}
                            temArquivo={!!arquivo}
                            contagens={
                                arquivo
                                    ? {
                                        tudo:
                                            (arquivo.name.toLowerCase().includes('xls') ? 1 : 0) * 4,
                                        ativos: 1,
                                        'sub-ativos': 1,
                                        pneus: 1,
                                        eventos: 1,
                                    }
                                    : undefined
                            }
                        />
                    </div>

                    {/* Card de ação */}
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-gradient-to-r from-accent/[0.03] to-transparent p-3 shadow-sm">
                        <div className="flex min-w-0 items-center gap-2">
                            <Zap size={12} className="shrink-0 text-accent" />
                            <div className="flex min-w-0 flex-col">
                                <span className="text-[0.6875rem] font-semibold text-text">
                                    {arquivo
                                        ? `Pronto para importar ${tipoSelecionado?.label.toLowerCase()}`
                                        : 'Aguardando arquivo'}
                                </span>
                                <span className="truncate text-[0.625rem] text-text-ter">
                                    {arquivo
                                        ? `${arquivo.name} · ${formatarTamanho(arquivo.size)}`
                                        : 'Arraste um arquivo na zona acima'}
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleImportar}
                            disabled={!arquivo || importar.isPending}
                            className={cn(
                                'flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-[0.75rem] font-semibold text-white transition-all',
                                !arquivo || importar.isPending
                                    ? 'cursor-not-allowed bg-accent/40'
                                    : 'bg-accent shadow-sm hover:bg-accent-hover hover:shadow-md',
                            )}
                        >
                            {importar.isPending ? (
                                <>
                                    <Loader2 size={13} className="animate-spin" />
                                    Importando...
                                </>
                            ) : (
                                <>
                                    <Sparkles size={13} />
                                    Importar
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* ============ COLUNA DIREITA: TEMPLATES + INSTRUÇÕES ============ */}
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
                                        onClick={() => setTemplateAberto(t)}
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
                                        onClick={() => setTemplateAberto(t)}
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
            </div>

            {/* ============================================================
          RESULTADO
         ============================================================ */}
            {mostrarResultado && (
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <CheckCircle2 size={12} className="text-accent" />
                            <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                                Resultado da importação
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMostrarResultado(null)}
                            className="text-[0.625rem] font-semibold text-text-ter hover:text-text"
                        >
                            Fechar
                        </button>
                    </div>
                    <ResumoImport item={mostrarResultado} />
                </div>
            )}

            {/* ============================================================
          HISTÓRICO
         ============================================================ */}
            <HistoricoImports
                historico={historico}
                onLimpar={() => {
                    setHistorico([]);
                    setMostrarResultado(null);
                }}
            />

            {/* ============================================================
          MODAL DE TEMPLATE
         ============================================================ */}
            <TemplatePreviewModal
                template={templateAberto}
                aberto={!!templateAberto}
                onFechar={() => setTemplateAberto(null)}
            />
        </div>
    );
}