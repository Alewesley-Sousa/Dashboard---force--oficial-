import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Settings,
  Layers,
  HardDrive,
  Plug,
  Info,
  SlidersHorizontal,
  BellRing,
} from 'lucide-react';
import { TabGeral } from '../components/TabGeral';
import { TabConstantes } from '../components/TabConstantes';
import { TabBackup } from '../components/TabBackup';
import { TabRegras } from '../components/TabRegras';
import { TabAlertas } from '../components/TabAlertas';
import { TabApi } from '../components/TabApi';
import { TabSobre } from '../components/TabSobre';
import { cn } from '@/lib/utils';

type Aba = 'geral' | 'regras' | 'alertas' | 'constantes' | 'backup' | 'api' | 'sobre';

const ABAS: Array<{
  id: Aba;
  label: string;
  icone: typeof Settings;
  descricao: string;
  cor: string;
  bg: string;
}> = [
  {
    id: 'geral',
    label: 'Geral',
    icone: Settings,
    descricao: 'Notificações, atalhos, ações',
    cor: 'text-accent',
    bg: 'bg-accent/10',
  },
  {
    id: 'regras',
    label: 'Regras',
    icone: SlidersHorizontal,
    descricao: 'Limites de pneu, prazos, lixeira',
    cor: 'text-[#8F6D2E]',
    bg: 'bg-c/10',
  },
  {
    id: 'alertas',
    label: 'Alertas',
    icone: BellRing,
    descricao: 'Crie alertas por condições',
    cor: 'text-d',
    bg: 'bg-d/10',
  },
  {
    id: 'constantes',
    label: 'Constantes',
    icone: Layers,
    descricao: 'Contratos, tipos, marcas',
    cor: 'text-[#04B2D9]',
    bg: 'bg-[#04B2D9]/10',
  },
  {
    id: 'backup',
    label: 'Backup',
    icone: HardDrive,
    descricao: 'Exportar, importar, base',
    cor: 'text-[#8F6D2E]',
    bg: 'bg-c/10',
  },
  {
    id: 'api',
    label: 'API',
    icone: Plug,
    descricao: 'Status, endpoints, logs',
    cor: 'text-[#376F51]',
    bg: 'bg-a/10',
  },
  {
    id: 'sobre',
    label: 'Sobre',
    icone: Info,
    descricao: 'Versão, tecnologia, changelog',
    cor: 'text-text-sec',
    bg: 'bg-subcard',
  },
];

export function ConfiguracoesPage() {
  const [params] = useSearchParams();
  const abaDaUrl = ABAS.find((a) => a.id === params.get('aba'))?.id;
  const [abaAtiva, setAbaAtiva] = useState<Aba>(abaDaUrl ?? 'geral');

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
              <Settings size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-text">
                Configurações
              </h1>
              <p className="text-[0.71875rem] text-text-sec">
                Gerencie regras, alertas, contratos, backup e integrações
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Abas como cards verticais (desktop) / pills (mobile) */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
        {ABAS.map((aba) => {
          const ativa = abaAtiva === aba.id;
          const Icone = aba.icone;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              className={cn(
                'group relative flex flex-col items-start gap-1.5 rounded-lg border-2 p-2.5 text-left transition-all',
                ativa
                  ? 'border-accent bg-accent/[0.05] shadow-sm'
                  : 'border-border bg-card hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm',
              )}
            >
              <div
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-md transition',
                  ativa ? `${aba.bg} ${aba.cor}` : 'bg-subcard text-text-ter',
                )}
              >
                <Icone size={15} />
              </div>
              <div className="min-w-0">
                <span
                  className={cn(
                    'block truncate text-[0.71875rem] font-bold',
                    ativa ? 'text-accent' : 'text-text',
                  )}
                >
                  {aba.label}
                </span>
                <span className="block truncate text-[0.5625rem] leading-tight text-text-ter">
                  {aba.descricao}
                </span>
              </div>
              {ativa && (
                <span className="absolute right-1.5 top-1.5 flex h-1.5 w-1.5 rounded-full bg-accent" />
              )}
            </button>
          );
        })}
      </div>

      {/* Conteúdo */}
      <div key={abaAtiva} style={{ animation: 'config-fade-in 250ms ease-out' }}>
        {abaAtiva === 'geral' && <TabGeral />}
        {abaAtiva === 'regras' && <TabRegras />}
        {abaAtiva === 'alertas' && <TabAlertas />}
        {abaAtiva === 'constantes' && <TabConstantes />}
        {abaAtiva === 'backup' && <TabBackup />}
        {abaAtiva === 'api' && <TabApi />}
        {abaAtiva === 'sobre' && <TabSobre />}
      </div>

      <style>{`
        @keyframes config-fade-in {
          0% { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}