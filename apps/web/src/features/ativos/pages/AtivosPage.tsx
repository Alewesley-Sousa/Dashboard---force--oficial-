import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { CONTRATOS } from '@/lib/constantes';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/ui/Pagination';
import { CampoBusca } from '@/components/ui/CampoBusca';
import { montarSugestoes } from '@/lib/sugestoes-busca';
import {
  useCriarAtivo,
  useEditarAtivo,
  useExcluirAtivo,
  type AtivoResponse,
} from '../hooks/useAtivosMutations';
import { useListarAtivos } from '../hooks/useAtivos';
import { AtivoForm } from '../components/AtivoForm';
import { AtivosTable } from '../components/AtivosTable';
import { AtivoDetalhesModal } from '../components/AtivoDetalhesModal';
import { useBuscaInicial } from '@/hooks/useBuscaInicial';

export function AtivosPage() {
  const [busca, setBusca] = useBuscaInicial();
  const [filtroContrato, setFiltroContrato] = useState('todos');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [wizardAberto, setWizardAberto] = useState(false);
  const [ativoEditando, setAtivoEditando] = useState<AtivoResponse | null>(null);
  const [ativoExcluindo, setAtivoExcluindo] = useState<AtivoResponse | null>(null);
  const [ativoDetalhes, setAtivoDetalhes] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [busca, filtroContrato, pageSize]);

  const { data, isLoading } = useListarAtivos({ page, pageSize });
  const criar = useCriarAtivo();
  const editar = useEditarAtivo();
  const excluir = useExcluirAtivo();

  const ativos = data?.items ?? [];
  const total = data?.total ?? 0;

  const buscaTabela = useDeferredValue(busca);
  const sugestoes = useMemo(
    () =>
      montarSugestoes(ativos, [
        { categoria: 'Código', valor: (a) => a.codigo },
        { categoria: 'Placa', valor: (a) => a.placa },
        { categoria: 'Tipo', valor: (a) => a.tipo },
        { categoria: 'Titular', valor: (a) => a.titular },
      ]),
    [ativos],
  );

  const filtrados = useMemo(() => {
    const termo = buscaTabela.trim().toLowerCase();
    return ativos.filter((a) => {
      if (filtroContrato !== 'todos' && a.contrato !== filtroContrato) return false;
      if (termo) {
        const alvo = `${a.codigo} ${a.placa ?? ''} ${a.tipo ?? ''} ${a.titular ?? ''}`.toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }, [ativos, buscaTabela, filtroContrato]);

  function abrirNovo() {
    setAtivoEditando(null);
    setWizardAberto(true);
  }

  function abrirEdicao(a: AtivoResponse) {
    setAtivoEditando(a);
    setWizardAberto(true);
  }

  function fecharWizard() {
    setWizardAberto(false);
    setAtivoEditando(null);
  }

  async function salvar(dados: Record<string, unknown>) {
    if (ativoEditando) {
      await editar.mutateAsync({ codigo: ativoEditando.codigo, dados });
      toast.success(`Ativo ${ativoEditando.codigo} atualizado`);
    } else {
      const novo = await criar.mutateAsync(dados);
      const codigo = (novo as AtivoResponse).codigo;
      toast.success(`Ativo ${codigo} criado`);
      setPage(1);
    }
    fecharWizard();
  }

  async function confirmarExclusao() {
    if (!ativoExcluindo) return;
    try {
      const resultado = await excluir.mutateAsync(ativoExcluindo.codigo);
      const qtdSubs = resultado?.subAtivosExcluidos ?? 0;
      const extra = qtdSubs > 0 ? ` e ${qtdSubs} sub-ativo${qtdSubs > 1 ? 's' : ''}` : '';
      toast.success(`${ativoExcluindo.codigo}${extra} movido${qtdSubs > 0 ? 's' : ''} para a lixeira`);
      setAtivoExcluindo(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir';
      toast.error(msg);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text">Ativos</h1>
          <p className="text-[0.75rem] text-text-sec">
            {total} ativo{total !== 1 ? 's' : ''} no total
            {filtroContrato !== 'todos' && ` · ${filtroContrato}`}
            {busca && ` · busca: "${busca}"`}
          </p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="flex items-center gap-1.5 rounded bg-accent px-3.5 py-2 text-[0.75rem] font-semibold text-white transition hover:bg-accent-hover"
        >
          <Plus size={14} />
          Novo ativo
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm">
        <CampoBusca
          valor={busca}
          onChange={setBusca}
          placeholder="Buscar por código, placa, tipo ou titular..."
          sugestoes={sugestoes}
        />

        <select
          value={filtroContrato}
          onChange={(e) => setFiltroContrato(e.target.value)}
          className="rounded border border-border bg-subcard px-2.5 py-1.5 text-xs font-medium text-text outline-none focus:border-accent"
          style={{ colorScheme: 'light dark' }}
        >
          <option value="todos">Todos os contratos</option>
          {CONTRATOS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <AtivosTable
          ativos={filtrados}
          carregando={isLoading}
          onVerDetalhes={(a) => setAtivoDetalhes(a.codigo)}
          onEditar={abrirEdicao}
          onExcluir={setAtivoExcluindo}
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

      <AtivoForm
        aberto={wizardAberto}
        modo={ativoEditando ? 'editar' : 'criar'}
        dadosIniciais={ativoEditando}
        onFechar={fecharWizard}
        onSalvar={salvar}
      />

<AtivoDetalhesModal
  ativoCodigo={ativoDetalhes}
  aberto={!!ativoDetalhes}
  onFechar={() => setAtivoDetalhes(null)}
  onEditar={(codigo) => {
    const ativo = ativos.find((a) => a.codigo === codigo);
    if (ativo) {
      setAtivoDetalhes(null);
      setAtivoEditando(ativo);
      setWizardAberto(true);
    }
  }}
  onExcluir={(codigo) => {
    const ativo = ativos.find((a) => a.codigo === codigo);
    if (ativo) {
      setAtivoDetalhes(null);
      setAtivoExcluindo(ativo);
    }
  }}
/>

      <ConfirmDialog
        aberto={!!ativoExcluindo}
        titulo={`Excluir ${ativoExcluindo?.codigo ?? ''}?`}
        descricao={
          'O ativo vai para a lixeira. Sub-ativos vinculados também serão excluídos junto. ' +
          'Você pode restaurar tudo pela aba Lixeira, se mudar de ideia.'
        }
        variante="danger"
        textoConfirmar="Mover para a lixeira"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setAtivoExcluindo(null)}
        carregando={excluir.isPending}
      />
    </div>
  );
}