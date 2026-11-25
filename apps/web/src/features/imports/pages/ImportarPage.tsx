import { useState } from 'react';
import {
    Upload,
    Loader2,
    CheckCircle2,
    Sparkles,
    Zap,
    Shield,
} from 'lucide-react';
import { toast } from 'sonner';
import { DropZone } from '../components/DropZone';
import { SincronizarGoogle } from '../components/SincronizarGoogle';
import { ResumoImport } from '../components/ResumoImport';
import { HistoricoImports } from '../components/HistoricoImports';
import { TemplatePreviewModal } from '../components/TemplatePreviewModal';
import { SeletorTipoImportacao } from '../components/SeletorTipoImportacao';
import { PainelTemplates } from '../components/PainelTemplates';
import { TIPOS_CONFIG } from '../components/seletor-tipo/tipos-config';
import {
    useImportar,
    ehImportTudo,
    formatarTamanho,
    type TipoImport,
    type ItemHistorico,
} from '../hooks/useImportar';
import { TEMPLATES, type TemplateImportacao } from '../lib/templates';
import { cn } from '@/lib/utils';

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

    const tipoSelecionado = TIPOS_CONFIG.find((t) => t.id === tipo);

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

                {/* ============ COLUNA DIREITA ============ */}
                <PainelTemplates onVerTemplate={(t) => setTemplateAberto(t)} />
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