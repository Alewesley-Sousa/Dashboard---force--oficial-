import { AlertCircle, CheckCircle2, CloudDownload, Loader2, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useSincronizarGoogle } from '@/features/imports/hooks/useGoogleSheets';
import { useStatusSincronizacao } from '../hooks/useSincronizacao';
import { BOTAO_PRIMARIO, CARTAO, dataHora, haQuanto, msgErro } from '../lib';
import { Esqueleto } from './Comuns';

export function PainelStatus() {
  const { data, isLoading, isError } = useStatusSincronizacao();
  const sincronizar = useSincronizarGoogle();

  if (isLoading) return <div className={CARTAO}><Esqueleto linhas={1} /></div>;
  if (isError || !data) {
    return (
      <div className={`${CARTAO} flex items-center gap-2 p-4 text-[0.75rem] text-d`}>
        <AlertCircle size={16} /> Não foi possível carregar o status da sincronização.
      </div>
    );
  }

  const { google, intervalo_minutos: intervalo, ultima, em_andamento: emAndamento } = data;
  const rodando = sincronizar.isPending || emAndamento;

  async function agora() {
    try {
      const r = await sincronizar.mutateAsync();
      const g = r.resultado.resumo_geral;
      toast.success(
        `Sincronizado: ${g.total_criados} novo(s), ${g.total_atualizados} atualizado(s)` +
          (r.mudancas_pendentes + r.ausentes_pendentes > 0 ? ' — há itens para revisar' : ''),
      );
    } catch (e) {
      toast.error(msgErro(e));
    }
  }

  const situacao = !google.configurado
    ? { cor: 'text-text-sec', icone: <Settings size={15} />, texto: 'Google não configurado' }
    : !ultima
      ? { cor: 'text-text-sec', icone: <CloudDownload size={15} />, texto: 'Ainda não sincronizou' }
      : ultima.sucesso
        ? { cor: 'text-a', icone: <CheckCircle2 size={15} />, texto: `Última sincronização ${haQuanto(ultima.iniciado_em)}` }
        : { cor: 'text-d', icone: <AlertCircle size={15} />, texto: `Última tentativa falhou ${haQuanto(ultima.iniciado_em)}` };

  return (
    <section className={`${CARTAO} p-4`} aria-label="Status da sincronização">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className={`flex items-center gap-1.5 text-[0.8125rem] font-semibold ${situacao.cor}`}>
            {situacao.icone} {situacao.texto}
          </p>
          <p className="text-[0.6875rem] text-text-sec">
            {!google.configurado
              ? `Falta ${google.faltando ?? 'configuração'}. O envio manual em Importar continua disponível.`
              : intervalo > 0
                ? `Automática a cada ${intervalo} min · próxima por volta de ${dataHora(data.proxima)}`
                : 'Automática desligada — só roda quando você clicar. Para ligar, defina GOOGLE_SYNC_INTERVALO_MINUTOS no .env da API.'}
          </p>
          {ultima && !ultima.sucesso && ultima.erro && (
            <p className="text-[0.6875rem] text-d">Motivo: {ultima.erro}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!google.configurado && (
            <Link to="/importar" className="text-[0.6875rem] text-accent hover:underline">
              Ir para Importar
            </Link>
          )}
          <button type="button" className={BOTAO_PRIMARIO} disabled={!google.configurado || rodando} onClick={agora}>
            {rodando ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
            {rodando ? 'Sincronizando…' : 'Sincronizar agora'}
          </button>
        </div>
      </div>
    </section>
  );
}
