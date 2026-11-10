import { useState, useMemo } from 'react';
import {
  Layers,
  Truck,
  Box,
  CircleDot,
  Filter,
  Database,
  Search,
} from 'lucide-react';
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
    descricao: 'Fabricantes usados nos ativos',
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
    titulo: 'Eixos de Pneu',
    descricao: 'Eixos usados nos pneus cadastrados',
    icone: CircleDot,
    cor: 'ciano',
    endpoint: '/pneus/opcoes',
    campo: 'eixos',
  },
];

/* ============================================================
   BLOCO DE UMA CONSTANTE (somente leitura)
   ============================================================ */

function BlocoConstante({ config }: { config: ConstanteConfig }) {
  const [busca, setBusca] = useState('');

  const { data } = useQuery({
    queryKey: ['constantes', config.endpoint],
    queryFn: () => apiFetch<unknown>(config.endpoint),
    staleTime: 30_000,
  });

  const valores: string[] = useMemo(() => {
    if (!data) return [];
    // /contratos devolve uma lista de objetos; os demais, { campo: string[] }
    if (Array.isArray(data)) {
      return data
        .map((c) => (c as Record<string, unknown>)[config.campo])
        .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
        .sort();
    }
    const v = (data as Record<string, unknown>)[config.campo];
    return Array.isArray(v) ? [...(v as string[])].sort() : [];
  }, [config, data]);

  const filtrados = busca.trim()
    ? valores.filter((v) => v.toLowerCase().includes(busca.toLowerCase()))
    : valores;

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
              {busca ? 'Nenhum resultado para a busca' : 'Nenhum valor encontrado nos dados'}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filtrados.map((v) => (
                <div
                  key={v}
                  className="rounded border border-border-sub bg-subcard px-2 py-1.5"
                >
                  <span className="block truncate text-[11px] text-text">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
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
            Valores que já aparecem nos dados cadastrados (somente leitura).
            Eles surgem sozinhos ao cadastrar ou importar registros. As listas
            de sugestões dos formulários ficam em{' '}
            <code className="rounded bg-hover px-1">src/config/opcoes.json</code>.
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