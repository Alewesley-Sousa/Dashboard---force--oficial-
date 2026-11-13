import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import {
  useCriarSubAtivo,
  useEditarSubAtivo,
  useExcluirSubAtivo,
  type SubAtivoResponse,
} from '../hooks/useSubAtivosMutations';
import { useListarSubAtivos } from '../hooks/useSubAtivos';
import { SubAtivoForm } from '../components/SubAtivoForm';
import { SubAtivosTable } from '../components/SubAtivosTable';
import { SubAtivoDetalhesModal } from '../components/SubAtivoDetalhesModal';

export function SubAtivosPage() {
  const [busca, setBusca] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [wizardAberto, setWizardAberto] = useState(false);
  const [subEditando, setSubEditando] = useState<SubAtivoResponse | null>(null);
  const [subExcluindo, setSubExcluindo] = useState<SubAtivoResponse | null>(null);
  const [subDetalhes, setSubDetalhes] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [busca, pageSize]);

  const { data, isLoading } = useListarSubAtivos({ page, pageSize });
  const criar = useCriarSubAtivo();
  const editar = useEditarSubAtivo();
  const excluir = useExcluirSubAtivo();

  const subAtivos = data?.items ?? [];
  const total = data?.total ?? 0;

  const filtrados = subAtivos.filter((s) => {
    if (!busca.trim()) return true;
    const alvo = `${s.codigo} ${s.tipo ?? ''} ${s.ativo_pai_codigo} ${s.marca ?? ''} ${s.modelo ?? ''} ${s.observacoes ?? ''}`.toLowerCase();
    return alvo.includes(busca.trim().toLowerCase());
  });

  function abrirNovo() {
    setSubEditando(null);
    setWizardAberto(true);
  }

  function abrirEdicao(s: SubAtivoResponse) {
    setSubEditando(s);
    setWizardAberto(true);
  }

  function fecharWizard() {
    setWizardAberto(false);
    setSubEditando(null);
  }

  async function salvar(dados: Record<string, unknown>) {
    if (subEditando) {
      await editar.mutateAsync({ codigo: subEditando.codigo, dados });
      toast.success(`Sub-ativo ${subEditando.codigo} atualizado`);
    } else {
      const novo = await criar.mutateAsync(dados);
      const codigo = (novo as SubAtivoResponse).codigo;
      toast.success(`Sub-ativo ${codigo} criado`);
      setPage(1);
    }
    fecharWizard();
  }

  async function confirmarExclusao() {
    if (!subExcluindo) return;
    try {
      await excluir.mutateAsync(subExcluindo.codigo);
      toast.success(`${subExcluindo.codigo} movido para a lixeira`);
      setSubExcluindo(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir';
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text">Sub-ativos</h1>
          <p className="text-[0.75rem] text-text-sec">
            {total} sub-ativo{total !== 1 ? 's' : ''} no total
            {busca && ` · busca: "${busca}"`}
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="flex items-center gap-1.5 rounded bg-accent px-3.5 py-2 text-[0.75rem] font-semibold text-white transition hover:bg-accent-hover"
        >
          <Plus size={14} />
          Novo sub-ativo
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm">
        <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded border border-border bg-subcard px-2.5 py-1.5 focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
          <Search size={14} className="shrink-0 text-text-ter" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código, tipo, ativo pai, marca..."
            className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
          />
        </div>
      </div>

      {/* Tabela + paginação */}
      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <SubAtivosTable
          subAtivos={filtrados}
          carregando={isLoading}
          onVerDetalhes={(s) => setSubDetalhes(s.codigo)}
          onEditar={abrirEdicao}
          onExcluir={setSubExcluindo}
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

      {/* Wizard */}
      <SubAtivoForm
        aberto={wizardAberto}
        modo={subEditando ? 'editar' : 'criar'}
        dadosIniciais={subEditando}
        onFechar={fecharWizard}
        onSalvar={salvar}
      />

      {/* Modal de detalhes */}
      <SubAtivoDetalhesModal
        subAtivoCodigo={subDetalhes}
        aberto={!!subDetalhes}
        onFechar={() => setSubDetalhes(null)}
        onEditar={(codigo) => {
          const sub = subAtivos.find((s) => s.codigo === codigo);
          if (sub) {
            setSubDetalhes(null);
            setSubEditando(sub);
            setWizardAberto(true);
          }
        }}
        onExcluir={(codigo) => {
          const sub = subAtivos.find((s) => s.codigo === codigo);
          if (sub) {
            setSubDetalhes(null);
            setSubExcluindo(sub);
          }
        }}
      />

      {/* Confirmação de exclusão */}
      <ConfirmDialog
        aberto={!!subExcluindo}
        titulo={`Excluir ${subExcluindo?.codigo ?? ''}?`}
        descricao={
          'O sub-ativo vai para a lixeira. Você pode restaurá-lo pela aba Lixeira, se mudar de ideia.'
        }
        variante="danger"
        textoConfirmar="Mover para a lixeira"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setSubExcluindo(null)}
        carregando={excluir.isPending}
      />
    </div>
  );
}