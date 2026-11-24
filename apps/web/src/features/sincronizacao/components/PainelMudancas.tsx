import { useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCheck, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { ENTIDADES_SYNC, ROTULO_ENTIDADE_SYNC, rotuloDoCampo, type EntidadeSync } from '@force/shared';
import { BotaoIcone } from '@/components/ui/BotaoIcone';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  useAceitarMudanca,
  useAceitarTodas,
  useMudancas,
  useRejeitarMudanca,
  useRejeitarTodas,
  type MudancaPendente,
} from '../hooks/useSincronizacao';
import { BOTAO, CARTAO, dataHora, mostrarValor, msgErro } from '../lib';
import { CampoFiltro, Codigo, Esqueleto, EtiquetaEntidade, FiltroChips, Vazio } from './Comuns';

type Grupo = { chave: string; entidade: EntidadeSync; codigo: string; mudancas: MudancaPendente[] };

function LinhaCampo({ m }: { m: MudancaPendente }) {
  const aceitar = useAceitarMudanca();
  const rejeitar = useRejeitarMudanca();
  const ocupado = aceitar.isPending || rejeitar.isPending;
  const onError = (e: Error) => toast.error(msgErro(e));
  const rotulo = rotuloDoCampo(m.entidade, m.campo);

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2">
      <div className="min-w-0">
        <p className="text-[0.6875rem] font-medium uppercase tracking-wide text-text-sec">{rotulo}</p>
        <p className="flex flex-wrap items-center gap-1.5 text-[0.8125rem]">
          <span className="rounded bg-d/10 px-1.5 py-0.5 text-d line-through decoration-d/50">{mostrarValor(m.valor_atual)}</span>
          <ArrowRight size={13} className="text-text-sec" aria-label="vira" />
          <span className="rounded bg-a/10 px-1.5 py-0.5 font-medium text-a">{mostrarValor(m.valor_novo)}</span>
        </p>
        <p className="mt-0.5 text-[0.625rem] text-text-sec">
          Veio de {m.origem === 'google' ? 'sincronização do Google' : 'envio manual'} em {dataHora(m.atualizado_em)}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <BotaoIcone
          tom="ver"
          title={`Aceitar ${rotulo}`}
          aria-label={`Aceitar mudança de ${rotulo}`}
          disabled={ocupado}
          onClick={() => aceitar.mutate(m.id, { onError })}
        >
          <Check size={15} />
        </BotaoIcone>
        <BotaoIcone
          tom="perigo"
          title={`Rejeitar ${rotulo} (manter o valor atual)`}
          aria-label={`Rejeitar mudança de ${rotulo}`}
          disabled={ocupado}
          onClick={() => rejeitar.mutate(m.id, { onError })}
        >
          <X size={15} />
        </BotaoIcone>
      </div>
    </li>
  );
}

export function PainelMudancas() {
  const { data, isLoading } = useMudancas();
  const aceitarTodas = useAceitarTodas();
  const rejeitarTodas = useRejeitarTodas();
  const [entidade, setEntidade] = useState<EntidadeSync | 'todos'>('todos');
  const [busca, setBusca] = useState('');
  const [confirmar, setConfirmar] = useState<'aceitar' | 'rejeitar' | null>(null);

  const itens = useMemo(() => data?.itens ?? [], [data]);

  const contagem = useMemo(() => {
    const c: Record<string, number> = { todos: itens.length };
    for (const e of ENTIDADES_SYNC) c[e] = itens.filter((m) => m.entidade === e).length;
    return c;
  }, [itens]);

  const grupos = useMemo<Grupo[]>(() => {
    const q = busca.trim().toLowerCase();
    const mapa = new Map<string, Grupo>();
    for (const m of itens) {
      if (entidade !== 'todos' && m.entidade !== entidade) continue;
      if (q && !m.codigo.toLowerCase().includes(q)) continue;
      const chave = `${m.entidade}:${m.codigo}`;
      const g = mapa.get(chave) ?? { chave, entidade: m.entidade, codigo: m.codigo, mudancas: [] };
      g.mudancas.push(m);
      mapa.set(chave, g);
    }
    return [...mapa.values()];
  }, [itens, entidade, busca]);

  function emLote() {
    const acao = confirmar;
    setConfirmar(null);
    const m = acao === 'aceitar' ? aceitarTodas : rejeitarTodas;
    m.mutate(undefined, {
      onSuccess: (r) => toast.success(`${(r as { total: number }).total} mudança(s) ${acao === 'aceitar' ? 'aceita(s)' : 'rejeitada(s)'}`),
      onError: (e) => toast.error(msgErro(e)),
    });
  }

  return (
    <section className={CARTAO} aria-label="Mudanças em campos rígidos">
      <header className="space-y-2 border-b border-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="max-w-xl text-[0.75rem] text-text-sec">
            A planilha trouxe um valor diferente em um campo protegido. <strong className="text-text">O valor atual continua valendo</strong>{' '}
            até você aceitar a mudança.
          </p>
          {itens.length > 1 && (
            <div className="flex gap-1.5">
              <button type="button" className={BOTAO} onClick={() => setConfirmar('aceitar')}>
                <CheckCheck size={13} /> Aceitar todas
              </button>
              <button type="button" className={BOTAO} onClick={() => setConfirmar('rejeitar')}>
                <X size={13} /> Rejeitar todas
              </button>
            </div>
          )}
        </div>
        {itens.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FiltroChips
              valor={entidade}
              onChange={setEntidade}
              opcoes={[
                { id: 'todos', label: 'Todas', total: contagem.todos },
                ...ENTIDADES_SYNC.map((e) => ({ id: e, label: ROTULO_ENTIDADE_SYNC[e], total: contagem[e] })),
              ]}
            />
            <CampoFiltro valor={busca} onChange={setBusca} placeholder="Buscar por código…" />
          </div>
        )}
      </header>

      {isLoading ? (
        <Esqueleto />
      ) : itens.length === 0 ? (
        <Vazio
          icone={<ShieldCheck size={20} />}
          titulo="Nada para revisar"
          texto="Os campos protegidos estão iguais à planilha. Quando algum vier diferente, ele aparece aqui para você decidir."
        />
      ) : grupos.length === 0 ? (
        <Vazio icone={<ShieldCheck size={20} />} titulo="Nenhum resultado" texto="Nenhuma mudança bate com esse filtro." />
      ) : (
        <ul className="divide-y divide-border">
          {grupos.map((g) => (
            <li key={g.chave} className="px-4 py-3">
              <div className="flex items-center gap-2">
                <EtiquetaEntidade entidade={g.entidade} />
                <Codigo entidade={g.entidade} codigo={g.codigo} />
                {g.mudancas.length > 1 && <span className="text-[0.6875rem] text-text-sec">{g.mudancas.length} campos</span>}
              </div>
              <ul className="mt-1 divide-y divide-border/60">
                {g.mudancas.map((m) => (
                  <LinhaCampo key={m.id} m={m} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        aberto={confirmar !== null}
        titulo={confirmar === 'aceitar' ? 'Aceitar todas as mudanças?' : 'Rejeitar todas as mudanças?'}
        descricao={
          confirmar === 'aceitar'
            ? `Os ${itens.length} campos serão atualizados com os valores da planilha.`
            : `Os ${itens.length} campos continuam como estão. Eles só voltam se a planilha trouxer outro valor.`
        }
        variante={confirmar === 'aceitar' ? 'default' : 'danger'}
        textoConfirmar={confirmar === 'aceitar' ? 'Aceitar todas' : 'Rejeitar todas'}
        onConfirmar={emLote}
        onCancelar={() => setConfirmar(null)}
      />
    </section>
  );
}
