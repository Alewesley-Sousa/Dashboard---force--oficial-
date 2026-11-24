import { useState, type ReactNode } from 'react';
import { GitCompareArrows, Lock, PackageMinus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PainelAusentes } from '../components/PainelAusentes';
import { PainelMudancas } from '../components/PainelMudancas';
import { PainelRigidos } from '../components/PainelRigidos';
import { PainelStatus } from '../components/PainelStatus';
import { useStatusSincronizacao } from '../hooks/useSincronizacao';

type Aba = 'mudancas' | 'ausentes' | 'rigidos';

export function SincronizacaoPage() {
  const { data } = useStatusSincronizacao();
  const [aba, setAba] = useState<Aba | null>(null);

  const mudancas = data?.mudancas_pendentes ?? 0;
  const ausentes = data?.ausentes_pendentes ?? 0;
  // Sem escolha do usuário, abre na primeira aba que tem algo para decidir.
  const ativa: Aba = aba ?? (mudancas > 0 ? 'mudancas' : ausentes > 0 ? 'ausentes' : 'mudancas');

  const abas: Array<{ id: Aba; rotulo: string; icone: ReactNode; total?: number }> = [
    { id: 'mudancas', rotulo: 'Mudanças', icone: <GitCompareArrows size={14} />, total: mudancas },
    { id: 'ausentes', rotulo: 'Sumiram da planilha', icone: <PackageMinus size={14} />, total: ausentes },
    { id: 'rigidos', rotulo: 'Campos protegidos', icone: <Lock size={14} /> },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <div>
        <h1 className="text-[1.125rem] font-semibold text-text">Sincronização</h1>
        <p className="text-[0.75rem] text-text-sec">
          O que a planilha trouxe de diferente e precisa da sua decisão. Nada muda nos campos protegidos nem é apagado sem você aprovar.
        </p>
      </div>

      <PainelStatus />

      <nav className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Seções da sincronização">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={ativa === a.id}
            onClick={() => setAba(a.id)}
            className={cn(
              '-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-[0.8125rem] font-medium transition',
              ativa === a.id ? 'border-accent text-accent' : 'border-transparent text-text-sec hover:text-text',
            )}
          >
            {a.icone}
            {a.rotulo}
            {a.total !== undefined && a.total > 0 && (
              <span className="rounded-full bg-c/20 px-1.5 text-[0.625rem] font-semibold text-[#8F6D2E]">{a.total}</span>
            )}
          </button>
        ))}
      </nav>

      {ativa === 'mudancas' && <PainelMudancas />}
      {ativa === 'ausentes' && <PainelAusentes />}
      {ativa === 'rigidos' && <PainelRigidos />}
    </div>
  );
}
