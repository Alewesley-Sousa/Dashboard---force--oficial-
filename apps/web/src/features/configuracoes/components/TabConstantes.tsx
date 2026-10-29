import { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Layers,
  Truck,
  Box,
  CircleDot,
  Filter,
  Database,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfigCard } from './ConfigCard';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

/* ============================================================
   TIPOS DE CONSTANTES
   ============================================================ */

type TipoConstante = 'contratos' | 'tipos' | 'marcas' | 'status' | 'posicoes';

type ConstanteConfig = {
  id: TipoConstante;
  titulo: string;
  descricao: string;
  icone: typeof Layers;
  cor: 'accent' | 'ciano' | 'amarelo' | 'verde';
  endpoint: string;
  campo: string;
};

const CONSTANTES: ConstanteConfig[] = [
  {
    id: 'contratos',
    titulo: 'Contratos',
    descricao: 'Siglas de contratos usadas nos ativos',
    icone: Layers,
    cor: 'accent',
    endpoint: '/contratos',
    campo: 'sigla',
  },
  {
    id: 'tipos',
    titulo: 'Tipos de Ativo',
    descricao: 'Categorias de veículos e equipamentos',
    icone: Truck,
    cor: 'ciano',
    endpoint: '/ativos/opcoes',
    campo: 'tipos',
  },
  {
    id: 'marcas',
    titulo: 'Marcas',
    descricao: 'Fabricantes usados em ativos e sub-ativos',
    icone: Box,
    cor: 'amarelo',
    endpoint: '/ativos/opcoes',
    campo: 'marcas',
  },
  {
    id: 'status',
    titulo: 'Status de Ativo',
    descricao: 'Status patrimonial (Alienado, Locado, etc.)',
    icone: Filter,
    cor: 'verde',
    endpoint: '/ativos/opcoes',
    campo: 'status',
  },
  {
    id: 'posicoes',
    titulo: 'Posições de Pneu',
    descricao: 'Eixos e posições físicas',
    icone: CircleDot,
    cor: 'ciano',
    endpoint: '/pneus/opcoes',
    campo: 'posicoes',
  },
];

/* ============================================================
   ITEM DE CONSTANTE (linha editável)
   ============================================================ */

function ItemConstante({
  valor,
  onDelete,
  onEdit,
  editando,
  onSalvarEdicao,
}: {
  valor: string;
  onDelete: () => void;
  onEdit: () => void;
  editando: boolean;
  onSalvarEdicao: (novo: string) => void;
}) {
  const [novoValor, setNovoValor] = useState(valor);

  if (editando) {
    return (
      <div className="flex items-center gap-1.5 rounded border border-accent/40 bg-accent/[0.04] px-2 py-1.5">
        <input
          type="text"
          value={novoValor}
          onChange={(e) => setNovoValor(e.target.value)}
          autoFocus
          className="flex-1 border-none bg-transparent text-[11px] text-text outline-none"
        />
        <button
          type="button"
          onClick={() => onSalvarEdicao(novoValor.trim())}
          className="flex h-5 w-5 items-center justify-center rounded text-a transition hover:bg-a/15"
        >
          <Check size={10} />
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="flex h-5 w-5 items-center justify-center rounded text-text-ter transition hover:bg-hover"
        >
          <X size={10} />
        </button>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-1.5 rounded border border-border-sub bg-subcard px-2 py-1.5 transition hover:border-accent/30 hover:bg-accent/[0.02]">
      <span className="flex-1 truncate text-[11px] text-text">{valor}</span>
      <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
        <button
          type="button"
          onClick={onEdit}
          className="flex h-5 w-5 items-center justify-center rounded text-text-ter transition hover:bg-accent/10 hover:text-accent"
          title="Editar"
        >
          <Edit2 size={9} />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="flex h-5 w-5 items-center justify-center rounded text-text-ter transition hover:bg-d/15 hover:text-d"
          title="Excluir"
        >
          <Trash2 size={9} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   BLOCO DE UMA CONSTANTE
   ============================================================ */

function BlocoConstante({ config }: { config: ConstanteConfig }) {
  const [busca, setBusca] = useState('');
  const [novoValor, setNovoValor] = useState('');
  const [adicionando, setAdicionando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);

  const { data: opcoes } = useQuery({
    queryKey: ['constantes', config.endpoint],
    queryFn: () => apiFetch<any>(config.endpoint),
    staleTime: 30_000,
  });

  const { data: contratosQ } = useQuery({
    queryKey: ['constantes-contratos'],
    queryFn: () => apiFetch<any[]>('/contratos').catch(() => []),
    staleTime: 30_000,
  });

  const valores: string[] = useMemo(() => {
    if (config.id === 'contratos') {
      const lista = Array.isArray(contratosQ) ? contratosQ : [];
      return lista.map((c: any) => c.sigla).filter(Boolean).sort();
    }
    if (!opcoes) return [];
    const v = opcoes[config.campo];
    return Array.isArray(v) ? v.sort() : [];
  }, [config, opcoes, contratosQ]);

  const filtrados = busca.trim()
    ? valores.filter((v) => v.toLowerCase().includes(busca.toLowerCase()))
    : valores;

  function adicionar() {
    if (!novoValor.trim()) return;
    toast.info(
      `"${novoValor}" — implementação de escrita chega na Fase 8`,
    );
    setNovoValor('');
    setAdicionando(false);
  }

  function excluir(valor: string) {
    toast.info(`Excluir "${valor}" — em desenvolvimento`);
  }

  function salvarEdicao(novo: string) {
    toast.info(`Editar para "${novo}" — em desenvolvimento`);
    setEditando(null);
  }

  return (
    <ConfigCard
      icone={config.icone}
      titulo={config.titulo}
      descricao={config.descricao}
      cor={config.cor}
    >
      <div className="flex flex-col gap-2">
        {/* Busca */}
        <div className="flex items-center gap-1.5 rounded border border-border-sub bg-subcard px-2 py-1 focus-within:border-accent">
          <Search size={10} className="shrink-0 text-text-ter" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder={`Buscar em ${config.titulo.toLowerCase()}...`}
            className="min-w-0 flex-1 border-none bg-transparent text-[10.5px] text-text outline-none placeholder:text-text-ter"
          />
          <span className="rounded-full bg-border px-1.5 text-[9px] font-bold text-text-ter">
            {filtrados.length}
          </span>
        </div>

        {/* Lista */}
        <div className="max-h-[280px] overflow-y-auto">
          {filtrados.length === 0 ? (
            <div className="py-4 text-center text-[10.5px] italic text-text-ter">
              {busca
                ? 'Nenhum resultado para a busca'
                : 'Nenhuma constante cadastrada'}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filtrados.map((v) => (
                <ItemConstante
                  key={v}
                  valor={v}
                  onDelete={() => excluir(v)}
                  onEdit={() => setEditando(v)}
                  editando={editando === v}
                  onSalvarEdicao={salvarEdicao}
                />
              ))}
            </div>
          )}
        </div>

        {/* Adicionar */}
        {adicionando ? (
          <div className="flex items-center gap-1.5 rounded border border-accent/40 bg-accent/[0.04] px-2 py-1.5">
            <input
              type="text"
              value={novoValor}
              onChange={(e) => setNovoValor(e.target.value)}
              placeholder="Novo valor"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') adicionar();
                if (e.key === 'Escape') setAdicionando(false);
              }}
              className="flex-1 border-none bg-transparent text-[11px] text-text outline-none"
            />
            <button
              type="button"
              onClick={adicionar}
              className="flex h-5 w-5 items-center justify-center rounded text-a transition hover:bg-a/15"
            >
              <Check size={10} />
            </button>
            <button
              type="button"
              onClick={() => setAdicionando(false)}
              className="flex h-5 w-5 items-center justify-center rounded text-text-ter transition hover:bg-hover"
            >
              <X size={10} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdicionando(true)}
            className="flex items-center justify-center gap-1 rounded border border-dashed border-border-sub px-2 py-1.5 text-[10.5px] font-semibold text-text-ter transition hover:border-accent/40 hover:text-accent"
          >
            <Plus size={10} />
            Adicionar {config.titulo.toLowerCase()}
          </button>
        )}
      </div>
    </ConfigCard>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function TabConstantes() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2 rounded-lg border border-accent/25 bg-accent/[0.04] p-3">
        <Database size={14} className="mt-0.5 shrink-0 text-accent" />
        <div className="flex flex-col">
          <span className="text-[11.5px] font-bold text-text">
            Constantes do sistema
          </span>
          <span className="text-[10px] leading-snug text-text-sec">
            Valores reutilizados em todos os formulários. Adicione, edite ou
            remova — as mudanças refletem automaticamente nos dropdowns de
            ativos, sub-ativos, pneus e eventos.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {CONSTANTES.map((c) => (
          <BlocoConstante key={c.id} config={c} />
        ))}
      </div>
    </div>
  );
}