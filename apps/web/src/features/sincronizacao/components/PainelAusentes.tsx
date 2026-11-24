import { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { ENTIDADES_SYNC, ROTULO_ENTIDADE_SYNC, type EntidadeSync } from '@force/shared';
import { BotaoIcone } from '@/components/ui/BotaoIcone';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAusentes, useAusentesEmLote, type AcaoLote, type ItemAusente } from '../hooks/useSincronizacao';
import { BOTAO, CARTAO, dataHora, msgErro } from '../lib';
import { CampoFiltro, Codigo, Esqueleto, EtiquetaEntidade, FiltroChips, Vazio } from './Comuns';

type Visao = 'pendentes' | 'mantidos';

export function PainelAusentes() {
  const { data, isLoading } = useAusentes();
  const lote = useAusentesEmLote();
  const [visao, setVisao] = useState<Visao>('pendentes');
  const [entidade, setEntidade] = useState<EntidadeSync | 'todos'>('todos');
  const [busca, setBusca] = useState('');
  const [marcados, setMarcados] = useState<Set<number>>(new Set());
  const [paraLixeira, setParaLixeira] = useState<ItemAusente[] | null>(null);

  const pendentes = useMemo(() => data?.pendentes ?? [], [data]);
  const mantidos = useMemo(() => data?.mantidos ?? [], [data]);
  const base = visao === 'pendentes' ? pendentes : mantidos;

  const contagem = useMemo(() => {
    const c: Record<string, number> = { todos: base.length };
    for (const e of ENTIDADES_SYNC) c[e] = base.filter((i) => i.entidade === e).length;
    return c;
  }, [base]);

  const visiveis = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return base.filter(
      (i) =>
        (entidade === 'todos' || i.entidade === entidade) &&
        (!q || i.codigo.toLowerCase().includes(q) || i.descricao.toLowerCase().includes(q)),
    );
  }, [base, entidade, busca]);

  // Só conta como marcado o que ainda está na lista (após filtrar ou decidir).
  const selecionados = visiveis.filter((i) => marcados.has(i.id));
  const todosMarcados = visiveis.length > 0 && selecionados.length === visiveis.length;

  function alternar(id: number) {
    setMarcados((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function marcarTodos() {
    setMarcados(todosMarcados ? new Set() : new Set(visiveis.map((i) => i.id)));
  }

  function aplicar(itens: ItemAusente[], acao: AcaoLote) {
    lote.mutate(
      { ids: itens.map((i) => i.id), acao },
      {
        onSuccess: (r) => {
          setMarcados(new Set());
          const verbo = { manter: 'mantido(s)', reabrir: 'reaberto(s)', lixeira: 'enviado(s) para a Lixeira' }[acao];
          if (r.falhas.length === 0) toast.success(`${r.ok} item(ns) ${verbo}`);
          else toast.warning(`${r.ok} ${verbo}, ${r.falhas.length} com problema: ${r.falhas[0]?.erro ?? ''}`);
        },
        onError: (e) => toast.error(msgErro(e)),
      },
    );
  }

  function confirmarLixeira() {
    if (paraLixeira) aplicar(paraLixeira, 'lixeira');
    setParaLixeira(null);
  }

  return (
    <section className={CARTAO} aria-label="Itens que sumiram da planilha">
      <header className="space-y-3 border-b border-border p-4">
        <p className="max-w-xl text-[0.75rem] text-text-sec">
          Estes itens estão no sistema, mas <strong className="text-text">não aparecem na planilha</strong>. Nada é apagado sozinho: mantenha o que
          deve ficar e envie o resto para a Lixeira (dá para restaurar depois).
        </p>

        <div className="flex gap-1 rounded-lg bg-bg p-1 text-[0.75rem] font-medium" role="tablist" aria-label="Situação">
          {(
            [
              ['pendentes', `Para decidir (${pendentes.length})`],
              ['mantidos', `Mantidos (${mantidos.length})`],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={visao === id}
              onClick={() => {
                setVisao(id);
                setMarcados(new Set());
              }}
              className={`flex-1 rounded-md px-3 py-1.5 transition ${
                visao === id ? 'bg-card text-text shadow-sm' : 'text-text-sec hover:text-text'
              }`}
            >
              {rotulo}
            </button>
          ))}
        </div>

        {base.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FiltroChips
              valor={entidade}
              onChange={setEntidade}
              opcoes={[
                { id: 'todos', label: 'Todos', total: contagem.todos },
                ...ENTIDADES_SYNC.map((e) => ({ id: e, label: ROTULO_ENTIDADE_SYNC[e], total: contagem[e] })),
              ]}
            />
            <CampoFiltro valor={busca} onChange={setBusca} placeholder="Buscar por código ou descrição…" />
          </div>
        )}
      </header>

      {visiveis.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg/50 px-4 py-2">
          <label className="flex cursor-pointer items-center gap-2 text-[0.75rem] text-text-sec">
            <input type="checkbox" checked={todosMarcados} onChange={marcarTodos} />
            {selecionados.length > 0 ? `${selecionados.length} selecionado(s)` : 'Selecionar todos'}
          </label>
          {selecionados.length > 0 && (
            <div className="flex gap-1.5">
              {visao === 'pendentes' ? (
                <>
                  <button type="button" className={BOTAO} disabled={lote.isPending} onClick={() => aplicar(selecionados, 'manter')}>
                    <Archive size={13} /> Manter
                  </button>
                  <button type="button" className={BOTAO} disabled={lote.isPending} onClick={() => setParaLixeira(selecionados)}>
                    <Trash2 size={13} /> Enviar para a Lixeira
                  </button>
                </>
              ) : (
                <button type="button" className={BOTAO} disabled={lote.isPending} onClick={() => aplicar(selecionados, 'reabrir')}>
                  <Undo2 size={13} /> Voltar para decidir
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {isLoading ? (
        <Esqueleto />
      ) : base.length === 0 ? (
        <Vazio
          icone={<CheckCircle2 size={20} />}
          titulo={visao === 'pendentes' ? 'Tudo em dia' : 'Nenhum item mantido'}
          texto={
            visao === 'pendentes'
              ? 'Todos os itens do sistema aparecem na planilha. Se algo sumir, ele será listado aqui.'
              : 'Itens que você decidir manter ficam guardados aqui, e não geram novos avisos.'
          }
        />
      ) : visiveis.length === 0 ? (
        <Vazio icone={<CheckCircle2 size={20} />} titulo="Nenhum resultado" texto="Nenhum item bate com esse filtro." />
      ) : (
        <ul className="divide-y divide-border">
          {visiveis.map((i) => (
            <li key={i.id} className="flex items-center gap-3 px-4 py-2.5">
              <input
                type="checkbox"
                checked={marcados.has(i.id)}
                onChange={() => alternar(i.id)}
                aria-label={`Selecionar ${i.codigo}`}
              />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <EtiquetaEntidade entidade={i.entidade} />
                  <Codigo entidade={i.entidade} codigo={i.codigo} />
                </p>
                <p className="truncate text-[0.6875rem] text-text-sec">
                  {i.descricao || 'Sem descrição'} · sumiu em {dataHora(i.detectado_em)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {visao === 'pendentes' ? (
                  <>
                    <button type="button" className={BOTAO} disabled={lote.isPending} onClick={() => aplicar([i], 'manter')}>
                      Manter
                    </button>
                    <BotaoIcone
                      tom="perigo"
                      title="Enviar para a Lixeira"
                      aria-label={`Enviar ${i.codigo} para a Lixeira`}
                      disabled={lote.isPending}
                      onClick={() => setParaLixeira([i])}
                    >
                      <Trash2 size={14} />
                    </BotaoIcone>
                  </>
                ) : (
                  <BotaoIcone
                    tom="editar"
                    title="Voltar para decidir"
                    aria-label={`Voltar ${i.codigo} para decidir`}
                    disabled={lote.isPending}
                    onClick={() => aplicar([i], 'reabrir')}
                  >
                    <Undo2 size={14} />
                  </BotaoIcone>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        aberto={paraLixeira !== null}
        titulo={`Enviar ${paraLixeira?.length ?? 0} item(ns) para a Lixeira?`}
        descricao={
          paraLixeira && paraLixeira.length === 1
            ? `${paraLixeira[0]?.codigo} sai das listas do sistema, mas pode ser restaurado pela Lixeira.`
            : 'Eles saem das listas do sistema, mas podem ser restaurados pela Lixeira.'
        }
        variante="danger"
        textoConfirmar="Enviar para a Lixeira"
        carregando={lote.isPending}
        onConfirmar={confirmarLixeira}
        onCancelar={() => setParaLixeira(null)}
      />
    </section>
  );
}
