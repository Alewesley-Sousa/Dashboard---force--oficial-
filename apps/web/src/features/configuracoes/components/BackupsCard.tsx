import { Clock, Download, History, Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { ConfigCard } from './ConfigCard';
import {
  formatarTamanho,
  urlDownloadBackup,
  useBackups,
  useCriarBackup,
} from '../hooks/useBackups';

function formatarData(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function BackupsCard() {
  const q = useBackups();
  const criar = useCriarBackup();
  const dados = q.data;

  function fazerBackup() {
    criar.mutate(undefined, {
      onSuccess: (b) => toast.success(`Backup criado (${formatarTamanho(b.tamanho)})`),
      onError: () => toast.error('Não foi possível criar o backup'),
    });
  }

  const automatico = dados && dados.config.intervalo_horas > 0;

  return (
    <ConfigCard
      icone={History}
      titulo="Backups do banco"
      descricao="Cópias completas do banco, guardadas no servidor"
      cor="verde"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border-sub bg-subcard px-3 py-2">
          <div className="flex items-center gap-2 text-[0.65625rem] text-text-sec">
            <Clock size={13} className="shrink-0 text-text-ter" />
            {!dados ? (
              <span>Carregando…</span>
            ) : automatico ? (
              <span>
                Automático a cada <strong className="text-text">{dados.config.intervalo_horas}h</strong>
                {' · '}mantém os últimos <strong className="text-text">{dados.config.manter}</strong>
              </span>
            ) : (
              <span>Backup automático desligado</span>
            )}
          </div>
          <button
            type="button"
            onClick={fazerBackup}
            disabled={criar.isPending}
            className="flex shrink-0 items-center gap-1.5 rounded-md bg-accent px-2.5 py-1.5 text-[0.65625rem] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
          >
            {criar.isPending ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            Fazer backup agora
          </button>
        </div>

        {q.isError && (
          <div className="rounded border border-d/25 bg-d/[0.05] px-2 py-1.5 text-[0.625rem] text-d">
            Não foi possível carregar os backups.
          </div>
        )}

        {dados && dados.backups.length === 0 && (
          <div className="rounded border border-dashed border-border px-3 py-4 text-center text-[0.65625rem] text-text-ter">
            Nenhum backup ainda. O primeiro automático é criado logo após a API iniciar.
          </div>
        )}

        {dados && dados.backups.length > 0 && (
          <ul className="flex max-h-[220px] flex-col divide-y divide-border-sub overflow-y-auto rounded-lg border border-border-sub">
            {dados.backups.map((b) => (
              <li key={b.nome} className="flex items-center justify-between gap-2 px-3 py-1.5">
                <div className="min-w-0">
                  <div className="text-[0.6875rem] font-medium text-text">{formatarData(b.criado_em)}</div>
                  <div className="text-[0.59375rem] text-text-ter">
                    {b.origem === 'auto' ? 'Automático' : 'Manual'} · {formatarTamanho(b.tamanho)}
                  </div>
                </div>
                <a
                  href={urlDownloadBackup(b.nome)}
                  download
                  title="Baixar este backup"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                >
                  <Download size={14} />
                </a>
              </li>
            ))}
          </ul>
        )}

        {dados && (
          <p className="text-[0.59375rem] leading-snug text-text-ter">
            Pasta: <span className="font-mono">{dados.config.pasta}</span>. Para restaurar, pare a API e
            substitua o arquivo do banco por um backup. Guarde cópias fora deste computador também.
          </p>
        )}
      </div>
    </ConfigCard>
  );
}
