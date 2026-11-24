import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Check, CloudDownload, Loader2, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ROTULO_ENTIDADE_SYNC, rotuloDoCampo, type CamposRigidos, type EntidadeSync } from '@force/shared';
import { ApiError } from '@/lib/api/client';
import { BotaoIcone } from '@/components/ui/BotaoIcone';
import { useSincronizarGoogle } from '@/features/imports/hooks/useGoogleSheets';
import {
  useAceitarMudanca,
  useAceitarTodas,
  useAusenteParaLixeira,
  useAusentes,
  useConfigRigidos,
  useManterAusente,
  useMudancas,
  useReabrirAusente,
  useRejeitarMudanca,
  useRejeitarTodas,
  useSalvarRigidos,
  useStatusSincronizacao,
  type ItemAusente,
  type MudancaPendente,
} from '../hooks/useSincronizacao';

const CARTAO = 'rounded-xl border border-border bg-card p-4 shadow-sm';
const BOTAO =
  'inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[0.75rem] font-medium text-text transition hover:bg-accent/10 hover:text-accent disabled:opacity-50';

function msgErro(e: unknown): string {
  return e instanceof ApiError ? e.message : 'Não foi possível concluir a ação';
}

function dataHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function mostrarValor(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(vazio)';
  return String(v);
}

function hrefDe(entidade: EntidadeSync): string | null {
  return { ativo: '/ativos', sub_ativo: '/sub-ativos', pneu: '/pneus', evento: null }[entidade];
}

function Codigo({ entidade, codigo }: { entidade: EntidadeSync; codigo: string }) {
  const href = hrefDe(entidade);
  return href ? (
    <Link to={href} className="font-mono text-[0.75rem] font-semibold text-accent hover:underline">
      {codigo}
    </Link>
  ) : (
    <span className="font-mono text-[0.75rem] font-semibold text-text">{codigo}</span>
  );
}

/* ---------- Sincronização ---------- */

function SecaoStatus() {
  const { data } = useStatusSincronizacao();
  const sincronizar = useSincronizarGoogle();
  if (!data) return null;
  const { google, intervalo_minutos: intervalo, ultima } = data;

  async function agora() {
    try {
      const r = await sincronizar.mutateAsync();
      toast.success(
        `Sincronizado: ${r.resultado.resumo_geral.total_criados} criados, ${r.resultado.resumo_geral.total_atualizados} atualizados`,
      );
    } catch (e) {
      toast.error(msgErro(e));
    }
  }

  return (
    <section className={CARTAO}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[0.8125rem] font-semibold text-text">Sincronização com o Google Sheets</h2>
          <p className="mt-0.5 text-[0.6875rem] text-text-sec">
            {!google.configurado
              ? `Não configurado: falta ${google.faltando ?? 'configuração'}.`
              : intervalo > 0
                ? `Automática a cada ${intervalo} min. Próxima por volta de ${dataHora(data.proxima)}.`
                : 'Automática desligada (defina GOOGLE_SYNC_INTERVALO_MINUTOS em apps/api/.env).'}
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-text-sec">
            Última execução: {dataHora(ultima?.iniciado_em)}
            {ultima && (ultima.sucesso ? ' — sucesso' : ` — falhou${ultima.erro ? `: ${ultima.erro}` : ''}`)}
          </p>
        </div>
        <button
          type="button"
          className={BOTAO}
          disabled={!google.configurado || sincronizar.isPending || data.em_andamento}
          onClick={agora}
        >
          {sincronizar.isPending ? <Loader2 size={14} className="animate-spin" /> : <CloudDownload size={14} />}
          Sincronizar agora
        </button>
      </div>
    </section>
  );
}

/* ---------- Itens ausentes ---------- */

function LinhaAusente({ item }: { item: ItemAusente }) {
  const manter = useManterAusente();
  const reabrir = useReabrirAusente();
  const lixeira = useAusenteParaLixeira();
  const ocupado = manter.isPending || reabrir.isPending || lixeira.isPending;

  const rodar = (m: { mutate: (id: number, o: { onError: (e: Error) => void }) => void }) =>
    m.mutate(item.id, { onError: (e) => toast.error(msgErro(e)) });

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="text-[0.75rem] text-text">
          <span className="mr-2 text-[0.625rem] uppercase tracking-wide text-text-sec">
            {ROTULO_ENTIDADE_SYNC[item.entidade]}
          </span>
          <Codigo entidade={item.entidade} codigo={item.codigo} />
        </p>
        {item.descricao && <p className="truncate text-[0.6875rem] text-text-sec">{item.descricao}</p>}
      </div>
      <div className="flex items-center gap-1">
        {item.estado === 'pendente' ? (
          <>
            <button type="button" className={BOTAO} disabled={ocupado} onClick={() => rodar(manter)}>
              <Archive size={13} /> Manter
            </button>
            <BotaoIcone
              tom="perigo"
              title="Enviar para a Lixeira"
              aria-label="Enviar para a Lixeira"
              disabled={ocupado}
              onClick={() => rodar(lixeira)}
            >
              <Trash2 size={14} />
            </BotaoIcone>
          </>
        ) : (
          <BotaoIcone tom="editar" title="Voltar para pendente" aria-label="Voltar para pendente" disabled={ocupado} onClick={() => rodar(reabrir)}>
            <Undo2 size={14} />
          </BotaoIcone>
        )}
      </div>
    </li>
  );
}

function SecaoAusentes() {
  const { data, isLoading } = useAusentes();
  const [verMantidos, setVerMantidos] = useState(false);
  const pendentes = data?.pendentes ?? [];
  const mantidos = data?.mantidos ?? [];

  return (
    <section className={CARTAO}>
      <h2 className="text-[0.8125rem] font-semibold text-text">
        Itens que sumiram da planilha{pendentes.length > 0 && ` (${pendentes.length})`}
      </h2>
      <p className="mt-0.5 text-[0.6875rem] text-text-sec">
        Estão no sistema, mas não aparecem mais na planilha. Nada é apagado sozinho: você decide manter ou enviar para a Lixeira.
      </p>
      {isLoading ? (
        <p className="mt-3 text-[0.75rem] text-text-sec">Carregando…</p>
      ) : pendentes.length === 0 ? (
        <p className="mt-3 text-[0.75rem] text-text-sec">Nenhum item pendente.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {pendentes.map((i) => (
            <LinhaAusente key={i.id} item={i} />
          ))}
        </ul>
      )}
      {mantidos.length > 0 && (
        <div className="mt-3 border-t border-border pt-2">
          <button type="button" className="text-[0.6875rem] text-accent hover:underline" onClick={() => setVerMantidos((v) => !v)}>
            {verMantidos ? 'Ocultar' : 'Ver'} mantidos ({mantidos.length})
          </button>
          {verMantidos && (
            <ul className="mt-1 divide-y divide-border">
              {mantidos.map((i) => (
                <LinhaAusente key={i.id} item={i} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------- Mudanças pendentes ---------- */

function LinhaMudanca({ m }: { m: MudancaPendente }) {
  const aceitar = useAceitarMudanca();
  const rejeitar = useRejeitarMudanca();
  const ocupado = aceitar.isPending || rejeitar.isPending;
  const onError = (e: Error) => toast.error(msgErro(e));

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="text-[0.75rem] text-text">
          <Codigo entidade={m.entidade} codigo={m.codigo} />
          <span className="ml-2 text-text-sec">{rotuloDoCampo(m.entidade, m.campo)}</span>
          <span className="ml-2 text-[0.625rem] uppercase tracking-wide text-text-sec">
            {m.origem === 'google' ? 'Google' : 'Upload manual'}
          </span>
        </p>
        <p className="text-[0.6875rem] text-text-sec">
          <span className="line-through">{mostrarValor(m.valor_atual)}</span>
          {' → '}
          <span className="font-medium text-text">{mostrarValor(m.valor_novo)}</span>
        </p>
      </div>
      <div className="flex items-center gap-1">
        <BotaoIcone tom="ver" title="Aceitar" aria-label="Aceitar" disabled={ocupado} onClick={() => aceitar.mutate(m.id, { onError })}>
          <Check size={14} />
        </BotaoIcone>
        <BotaoIcone tom="perigo" title="Rejeitar" aria-label="Rejeitar" disabled={ocupado} onClick={() => rejeitar.mutate(m.id, { onError })}>
          <X size={14} />
        </BotaoIcone>
      </div>
    </li>
  );
}

function SecaoMudancas() {
  const { data, isLoading } = useMudancas();
  const aceitarTodas = useAceitarTodas();
  const rejeitarTodas = useRejeitarTodas();
  const itens = data?.itens ?? [];

  function emLote(m: typeof aceitarTodas, verbo: string) {
    m.mutate(undefined, {
      onSuccess: (r) => toast.success(`${(r as { total: number }).total} mudança(s) ${verbo}`),
      onError: (e) => toast.error(msgErro(e)),
    });
  }

  return (
    <section className={CARTAO}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[0.8125rem] font-semibold text-text">
          Mudanças em campos rígidos{itens.length > 0 && ` (${itens.length})`}
        </h2>
        {itens.length > 1 && (
          <div className="flex gap-1.5">
            <button type="button" className={BOTAO} disabled={aceitarTodas.isPending} onClick={() => emLote(aceitarTodas, 'aceita(s)')}>
              <Check size={13} /> Aceitar todas
            </button>
            <button type="button" className={BOTAO} disabled={rejeitarTodas.isPending} onClick={() => emLote(rejeitarTodas, 'rejeitada(s)')}>
              <RotateCcw size={13} /> Rejeitar todas
            </button>
          </div>
        )}
      </div>
      <p className="mt-0.5 text-[0.6875rem] text-text-sec">
        A planilha trouxe um valor diferente num campo marcado como rígido. O valor atual continua valendo até você aceitar.
      </p>
      {isLoading ? (
        <p className="mt-3 text-[0.75rem] text-text-sec">Carregando…</p>
      ) : itens.length === 0 ? (
        <p className="mt-3 text-[0.75rem] text-text-sec">Nenhuma mudança pendente.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {itens.map((m) => (
            <LinhaMudanca key={m.id} m={m} />
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Configuração dos campos rígidos ---------- */

function SecaoRigidos() {
  const { data } = useConfigRigidos();
  const salvar = useSalvarRigidos();
  const [rascunho, setRascunho] = useState<CamposRigidos | null>(null);
  if (!data) return null;

  const atual = rascunho ?? data.rigidos;
  const sujo = rascunho !== null;

  function alternar(ent: keyof CamposRigidos, campo: string) {
    const lista = atual[ent];
    setRascunho({
      ...atual,
      [ent]: lista.includes(campo) ? lista.filter((c) => c !== campo) : [...lista, campo],
    });
  }

  function gravar() {
    if (!rascunho) return;
    salvar.mutate(rascunho, {
      onSuccess: () => {
        setRascunho(null);
        toast.success('Campos rígidos salvos');
      },
      onError: (e) => toast.error(msgErro(e)),
    });
  }

  return (
    <section className={CARTAO}>
      <h2 className="text-[0.8125rem] font-semibold text-text">Campos rígidos</h2>
      <p className="mt-0.5 text-[0.6875rem] text-text-sec">
        Marcados aqui, não mudam sozinhos quando a planilha traz outro valor (vale também para o envio manual): a mudança vai para a fila acima.
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {(Object.keys(data.opcoes) as Array<keyof CamposRigidos>).map((ent) => (
          <fieldset key={ent}>
            <legend className="mb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-text-sec">
              {ROTULO_ENTIDADE_SYNC[ent]}
            </legend>
            <div className="space-y-1">
              {data.opcoes[ent].map((o) => (
                <label key={o.campo} className="flex cursor-pointer items-center gap-2 text-[0.75rem] text-text">
                  <input type="checkbox" checked={atual[ent].includes(o.campo)} onChange={() => alternar(ent, o.campo)} />
                  {o.rotulo}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {sujo && (
        <div className="mt-3 flex gap-2">
          <button type="button" className={BOTAO} disabled={salvar.isPending} onClick={gravar}>
            Salvar
          </button>
          <button type="button" className={BOTAO} onClick={() => setRascunho(null)}>
            Descartar
          </button>
        </div>
      )}
    </section>
  );
}

export function SincronizacaoPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div>
        <h1 className="text-[1.125rem] font-semibold text-text">Sincronização</h1>
        <p className="text-[0.75rem] text-text-sec">Acompanhe o que mudou na planilha e decida o que fazer.</p>
      </div>
      <SecaoStatus />
      <SecaoMudancas />
      <SecaoAusentes />
      <SecaoRigidos />
    </div>
  );
}
