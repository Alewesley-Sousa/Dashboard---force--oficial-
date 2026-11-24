import { CloudDownload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useSincronizarGoogle, useStatusGoogle } from '../hooks/useGoogleSheets';
import type { ItemHistorico } from '../hooks/useImportar';

type Props = {
  /** Recebe o resultado no mesmo formato do envio manual (relatório e histórico). */
  onResultado: (item: ItemHistorico) => void;
  /** Bloqueia o botão enquanto outra importação está em andamento. */
  desabilitado?: boolean;
};

/** Cartão "Sincronizar com o Google Sheets": baixa a planilha configurada e importa tudo. */
export function SincronizarGoogle({ onResultado, desabilitado }: Props) {
  const status = useStatusGoogle();
  const sincronizar = useSincronizarGoogle();

  if (status.isLoading || status.isError || !status.data) return null;
  const { configurado, conta, faltando } = status.data;

  async function handleSincronizar() {
    const inicio = Date.now();
    try {
      const r = await sincronizar.mutateAsync();
      const sucesso = r.resultado.resumo_geral.total_erros === 0;
      onResultado({
        id: `${Date.now()}-${Math.random()}`,
        data: new Date(),
        tipo: 'tudo',
        arquivo: `${r.arquivo} (Google Sheets)`,
        tamanho: r.bytes,
        resultado: r.resultado,
        sucesso,
        tempoMs: Date.now() - inicio,
      });
      if (sucesso) toast.success('Sincronização concluída com sucesso');
      else toast.warning('Sincronização concluída com erros — veja o relatório');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao sincronizar com o Google Sheets');
    }
  }

  const bloqueado = !configurado || sincronizar.isPending || desabilitado;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <CloudDownload size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[0.78125rem] font-semibold text-text">Sincronizar com o Google Sheets</p>
            <p className="text-[0.65625rem] text-text-sec">
              {configurado
                ? 'Baixa a planilha configurada e importa tudo, como o envio manual abaixo.'
                : `Não configurado: falta ${faltando ?? 'configuração'}. O envio manual abaixo continua disponível.`}
            </p>
            {configurado && conta && (
              <p className="truncate text-[0.59375rem] text-text-ter">Conta de serviço: {conta}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSincronizar}
          disabled={bloqueado}
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-2 text-[0.75rem] font-semibold text-white transition-all',
            bloqueado ? 'cursor-not-allowed bg-accent/40' : 'bg-accent shadow-sm hover:bg-accent-hover hover:shadow-md',
          )}
        >
          {sincronizar.isPending ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              Sincronizando...
            </>
          ) : (
            'Sincronizar agora'
          )}
        </button>
      </div>
    </div>
  );
}
