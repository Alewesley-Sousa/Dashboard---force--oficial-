import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import {
  useCriarPneu,
  useEditarPneu,
  useExcluirPneu,
  type PneuResponse,
} from '../hooks/usePneusMutations';
import { useListarPneus, type FiltrosPneus } from '../hooks/usePneus';
import { PneuForm } from '../components/PneuForm';
import { PneusTable } from '../components/PneusTable';
import { montarSugestoes } from '@/lib/sugestoes-busca';
import { PneusFiltros } from '../components/PneusFiltros';
import { useBuscaInicial } from '@/hooks/useBuscaInicial';

export function PneusPage() {
  const [busca, setBusca] = useBuscaInicial();
  const [filtros, setFiltros] = useState<FiltrosPneus>({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [wizardAberto, setWizardAberto] = useState(false);
  const [pneuEditando, setPneuEditando] = useState<PneuResponse | null>(null);
  const [pneuExcluindo, setPneuExcluindo] = useState<PneuResponse | null>(null);

  // Reset página quando filtros mudam
  useEffect(() => {
    setPage(1);
  }, [busca, filtros, pageSize]);

  const { data, isLoading } = useListarPneus({ filtros, page, pageSize });
  const criar = useCriarPneu();
  const editar = useEditarPneu();
  const excluir = useExcluirPneu();

  const pneus = data?.items ?? [];
  const total = data?.total ?? 0;

  // Busca client-side na página atual
  const buscaTabela = useDeferredValue(busca);
  const sugestoes = useMemo(
    () =>
      montarSugestoes(pneus, [
        { categoria: 'Código', valor: (p) => p.codigo },
        { categoria: 'Ativo', valor: (p) => p.ativo_pai_codigo },
        { categoria: 'Marca', valor: (p) => p.marca },
        { categoria: 'Medida', valor: (p) => p.medida },
        { categoria: 'DOT', valor: (p) => p.dot },
      ]),
    [pneus],
  );

  const filtrados = useMemo(() => {
    if (!buscaTabela.trim()) return pneus;
    const termo = buscaTabela.trim().toLowerCase();
    return pneus.filter((p) => {
      const alvo = `${p.codigo} ${p.ativo_pai_codigo ?? ''} ${p.eixo ?? ''} ${p.lado ?? ''} ${p.marca ?? ''} ${p.medida ?? ''} ${p.dot ?? ''} ${p.sulco_atual ?? ''}`.toLowerCase();
      return alvo.includes(termo);
    });
  }, [pneus, buscaTabela]);

  function abrirNovo() {
    setPneuEditando(null);
    setWizardAberto(true);
  }

  function abrirEdicao(p: PneuResponse) {
    setPneuEditando(p);
    setWizardAberto(true);
  }

  function fecharWizard() {
    setWizardAberto(false);
    setPneuEditando(null);
  }

  async function salvar(dados: Record<string, unknown>) {
    if (pneuEditando) {
      await editar.mutateAsync({ codigo: pneuEditando.codigo, dados });
      toast.success(`Pneu ${pneuEditando.codigo} atualizado`);
    } else {
      const novo = await criar.mutateAsync(dados);
      const codigo = (novo as PneuResponse).codigo;
      toast.success(`Pneu ${codigo} criado`);
      setPage(1);
    }
    fecharWizard();
  }

  async function confirmarExclusao() {
    if (!pneuExcluindo) return;
    try {
      await excluir.mutateAsync(pneuExcluindo.codigo);
      toast.success(`${pneuExcluindo.codigo} movido para a lixeira`);
      setPneuExcluindo(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir';
      toast.error(msg);
    }
  }

  function limparFiltros() {
    setBusca('');
    setFiltros({});
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text">Pneus</h1>
          <p className="text-[0.75rem] text-text-sec">
            {total} pneu{total !== 1 ? 's' : ''} no total
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="flex items-center gap-1.5 rounded bg-accent px-3.5 py-2 text-[0.75rem] font-semibold text-white transition hover:bg-accent-hover"
        >
          <Plus size={14} />
          Novo pneu
        </button>
      </div>

      <PneusFiltros
        busca={busca}
        onBuscaChange={setBusca}
        sugestoes={sugestoes}
        filtros={filtros}
        onFiltrosChange={setFiltros}
        onLimpar={limparFiltros}
      />

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <PneusTable
          pneus={filtrados}
          carregando={isLoading}
          onEditar={abrirEdicao}
          onExcluir={setPneuExcluindo}
        />

        {total > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
          />
        )}
      </div>

      <PneuForm
        aberto={wizardAberto}
        modo={pneuEditando ? 'editar' : 'criar'}
        dadosIniciais={pneuEditando}
        onFechar={fecharWizard}
        onSalvar={salvar}
      />

      <ConfirmDialog
        aberto={!!pneuExcluindo}
        titulo={`Excluir ${pneuExcluindo?.codigo ?? ''}?`}
        descricao={
          'O pneu vai para a lixeira. Você pode restaurá-lo pela aba Lixeira, se mudar de ideia.'
        }
        variante="danger"
        textoConfirmar="Mover para a lixeira"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setPneuExcluindo(null)}
        carregando={excluir.isPending}
      />
    </div>
  );
}