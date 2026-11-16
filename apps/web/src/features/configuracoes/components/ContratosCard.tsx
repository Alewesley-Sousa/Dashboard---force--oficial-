import { useState } from 'react';
import { Check, Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ApiError } from '@/lib/api/client';
import { ConfigCard } from './ConfigCard';
import {
  useContratosConfig,
  useCriarContrato,
  useEditarContrato,
  useExcluirContrato,
  type Contrato,
} from '../hooks/useContratosConfig';

const INPUT =
  'min-w-0 rounded border border-border bg-card px-2 py-1 text-[0.6875rem] text-text outline-none focus:border-accent';

function mensagemDeErro(e: unknown, padrao: string): string {
  return e instanceof ApiError ? e.message : padrao;
}

export function ContratosCard() {
  const { data: contratos = [], isLoading } = useContratosConfig();
  const criar = useCriarContrato();
  const editar = useEditarContrato();
  const excluir = useExcluirContrato();

  const [novaSigla, setNovaSigla] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [edSigla, setEdSigla] = useState('');
  const [edNome, setEdNome] = useState('');
  const [excluindo, setExcluindo] = useState<Contrato | null>(null);

  function adicionar() {
    criar.mutate(
      { sigla: novaSigla, nome: novoNome },
      {
        onSuccess: (c) => {
          toast.success(`Contrato ${c.sigla} criado`);
          setNovaSigla('');
          setNovoNome('');
        },
        onError: (e) => toast.error(mensagemDeErro(e, 'Não foi possível criar o contrato')),
      },
    );
  }

  function comecarEdicao(c: Contrato) {
    setEditandoId(c.id);
    setEdSigla(c.sigla);
    setEdNome(c.nome);
  }

  function salvarEdicao(c: Contrato) {
    editar.mutate(
      { id: c.id, sigla: edSigla, nome: edNome },
      {
        onSuccess: () => {
          toast.success('Contrato atualizado');
          setEditandoId(null);
        },
        onError: (e) => toast.error(mensagemDeErro(e, 'Não foi possível salvar')),
      },
    );
  }

  function confirmarExclusao() {
    if (!excluindo) return;
    excluir.mutate(excluindo.id, {
      onSuccess: () => {
        toast.success(`Contrato ${excluindo.sigla} excluído`);
        setExcluindo(null);
      },
      onError: (e) => {
        toast.error(mensagemDeErro(e, 'Não foi possível excluir'));
        setExcluindo(null);
      },
    });
  }

  return (
    <ConfigCard
      icone={Layers}
      titulo="Contratos"
      descricao="Siglas usadas nos ativos. Renomear a sigla atualiza os ativos."
      cor="accent"
    >
      <div className="flex flex-col gap-2">
        <div className="flex max-h-[300px] flex-col gap-1 overflow-y-auto">
          {isLoading && <div className="py-3 text-center text-[0.65625rem] text-text-ter">Carregando…</div>}
          {!isLoading && contratos.length === 0 && (
            <div className="py-3 text-center text-[0.65625rem] italic text-text-ter">
              Nenhum contrato cadastrado
            </div>
          )}
          {contratos.map((c) =>
            editandoId === c.id ? (
              <div key={c.id} className="flex items-center gap-1.5 rounded border border-accent/40 bg-subcard p-1.5">
                <input
                  value={edSigla}
                  onChange={(e) => setEdSigla(e.target.value.toUpperCase())}
                  className={`${INPUT} w-20 font-mono uppercase`}
                  aria-label="Sigla"
                  maxLength={20}
                />
                <input
                  value={edNome}
                  onChange={(e) => setEdNome(e.target.value)}
                  className={`${INPUT} flex-1`}
                  aria-label="Nome"
                  maxLength={80}
                />
                <button
                  type="button"
                  onClick={() => salvarEdicao(c)}
                  disabled={editar.isPending}
                  title="Salvar"
                  className="flex h-6 w-6 items-center justify-center rounded text-a hover:bg-a/10 disabled:opacity-50"
                >
                  <Check size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setEditandoId(null)}
                  title="Cancelar"
                  className="flex h-6 w-6 items-center justify-center rounded text-text-sec hover:bg-hover"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div
                key={c.id}
                className="flex items-center gap-2 rounded border border-border-sub bg-subcard px-2 py-1.5"
              >
                <span className="w-16 shrink-0 font-mono text-[0.6875rem] font-semibold text-text">{c.sigla}</span>
                <span className="min-w-0 flex-1 truncate text-[0.6875rem] text-text-sec">{c.nome}</span>
                <span className="shrink-0 rounded-full bg-border px-1.5 text-[0.5625rem] font-bold text-text-sec">
                  {c.ativos} ativo{c.ativos === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => comecarEdicao(c)}
                  title="Editar"
                  className="flex h-6 w-6 items-center justify-center rounded text-text-sec hover:bg-accent-soft hover:text-accent"
                >
                  <Pencil size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setExcluindo(c)}
                  title="Excluir"
                  className="flex h-6 w-6 items-center justify-center rounded text-text-sec hover:bg-d/15 hover:text-d"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ),
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            adicionar();
          }}
          className="flex items-center gap-1.5 border-t border-border-sub pt-2"
        >
          <input
            value={novaSigla}
            onChange={(e) => setNovaSigla(e.target.value.toUpperCase())}
            placeholder="Sigla"
            className={`${INPUT} w-20 font-mono uppercase`}
            aria-label="Nova sigla"
            maxLength={20}
          />
          <input
            value={novoNome}
            onChange={(e) => setNovoNome(e.target.value)}
            placeholder="Nome do contrato"
            className={`${INPUT} flex-1`}
            aria-label="Novo nome"
            maxLength={80}
          />
          <button
            type="submit"
            disabled={criar.isPending || !novaSigla.trim() || !novoNome.trim()}
            className="flex shrink-0 items-center gap-1 rounded bg-accent px-2.5 py-1 text-[0.65625rem] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
          >
            <Plus size={12} /> Adicionar
          </button>
        </form>
      </div>

      <ConfirmDialog
        aberto={!!excluindo}
        titulo={`Excluir o contrato ${excluindo?.sigla ?? ''}?`}
        descricao={
          excluindo && excluindo.ativos > 0
            ? `${excluindo.sigla} é usado por ${excluindo.ativos} ativo(s). Mude o contrato deles antes: a exclusão será recusada.`
            : 'O contrato some da lista. Nenhum ativo usa essa sigla.'
        }
        variante="danger"
        textoConfirmar="Excluir"
        carregando={excluir.isPending}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </ConfigCard>
  );
}
