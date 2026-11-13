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
import { ContratosCard } from './ContratosCard';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

/* ============================================================
   TIPOS DE CONSTANTES
   ============================================================ */

type TipoConstante = 'tipos' | 'marcas' | 'status' | 'posicoes';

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
            className="min-w-0 flex-1 border-none bg-transparent text-[0.65625rem] text-text outline-none placeholder:text-text-ter"
          />
          <span className="rounded-full bg-border px-1.5 text-[0.5625rem] font-bold text-text-ter">
            {filtrados.length}
          </span>
        </div>

        {/* Lista */}
        <div className="max-h-[280px] overflow-y-auto">
          {filtrados.length === 0 ? (
            <div className="py-4 text-center text-[0.65625rem] italic text-text-ter">
              {busca ? 'Nenhum resultado para a busca' : 'Nenhum valor encontrado nos dados'}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {filtrados.map((v) => (
                <div
                  key={v}
                  className="rounded border border-border-sub bg-subcard px-2 py-1.5"
                >
                  <span className="block truncate text-[0.6875rem] text-text">{v}</span>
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
          <span className="text-[0.71875rem] font-bold text-text">
            Constantes do sistema
          </span>
          <span className="text-[0.625rem] leading-snug text-text-sec">
            Os contratos podem ser criados, renomeados e excluídos aqui. As demais
            listas só mostram o que já aparece nos dados cadastrados (somente
            leitura): surgem sozinhas ao cadastrar ou importar. As listas
            de sugestões dos formulários ficam em{' '}
            <code className="rounded bg-hover px-1">src/config/opcoes.json</code>.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ContratosCard />
        {CONSTANTES.map((c) => (
          <BlocoConstante key={c.id} config={c} />
        ))}
      </div>
    </div>
  );
}