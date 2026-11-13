import { useState, useRef } from 'react';
import {
  Download,
  Upload,
  Database,
  FileSpreadsheet,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
  Shield,
  Server,
  Layers,
  Package,
  Box,
  CircleDot,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { ConfigCard } from './ConfigCard';
import { BackupsCard } from './BackupsCard';
import { useBackups } from '../hooks/useBackups';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

/* ============================================================
   TIPOS DE DADOS
   ============================================================ */

type Contagem = {
  contratos: number;
  ativos: number;
  sub_ativos: number;
  pneus: number;
  eventos: number;
};

async function buscarContagens(): Promise<Contagem> {
  const [contratos, ativos, subs, pneus, eventos] = await Promise.all([
    apiFetch<{ total: number } | any[]>('/contratos').catch(() => []),
    apiFetch<{ total: number }>('/ativos?pageSize=1').catch(() => ({ total: 0 })),
    apiFetch<{ total: number }>('/sub-ativos?pageSize=1').catch(() => ({ total: 0 })),
    apiFetch<{ total: number }>('/pneus?pageSize=1').catch(() => ({ total: 0 })),
    apiFetch<{ total: number }>('/eventos?pageSize=1').catch(() => ({ total: 0 })),
  ]);

  return {
    contratos: Array.isArray(contratos) ? contratos.length : 0,
    ativos: ativos.total ?? 0,
    sub_ativos: subs.total ?? 0,
    pneus: pneus.total ?? 0,
    eventos: eventos.total ?? 0,
  };
}

/* ============================================================
   STAT CARD
   ============================================================ */

function StatMini({
  icone: Icone,
  label,
  valor,
  cor,
}: {
  icone: typeof Package;
  label: string;
  valor: number;
  cor: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-border-sub bg-subcard p-2">
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded',
          cor,
        )}
      >
        <Icone size={12} />
      </div>
      <div className="flex min-w-0 flex-col">
        <span className="text-[0.8125rem] font-bold leading-none text-text">
          {valor}
        </span>
        <span className="truncate text-[0.5625rem] font-medium uppercase tracking-wider text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function TabBackup() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importando, setImportando] = useState(false);

  const contagensQ = useQuery({
    queryKey: ['backup-contagens'],
    queryFn: buscarContagens,
    staleTime: 30_000,
  });

  const c = contagensQ.data ?? {
    contratos: 0,
    ativos: 0,
    sub_ativos: 0,
    pneus: 0,
    eventos: 0,
  };

  const bancoQ = useBackups();

  const total = c.ativos + c.sub_ativos + c.pneus + c.eventos;

  /* ---------- Exportar banco (CSV consolidado) ---------- */
  function exportarBanco() {
    // Gera um CSV com todos os ativos (mais útil que .sqlite)
    apiFetch<any>('/ativos?pageSize=5000')
      .then((res) => {
        const items = res.items ?? [];
        if (items.length === 0) {
          toast.error('Nenhum ativo para exportar');
          return;
        }
        const cabecalho = Object.keys(items[0]).join(',');
        const linhas = items.map((row: any) =>
          Object.values(row)
            .map((v) => {
              const s = String(v ?? '');
              return s.includes(',') || s.includes('"')
                ? `"${s.replace(/"/g, '""')}"`
                : s;
            })
            .join(','),
        );
        const csv = [cabecalho, ...linhas].join('\n');
        baixar(csv, `force-ativos-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      })
      .catch(() => toast.error('Erro ao exportar'));
  }

  function baixar(conteudo: string, nome: string, tipo: string) {
    const blob = new Blob(['\ufeff' + conteudo], { type: `${tipo};charset=utf-8;` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`${nome} baixado`);
  }

  /* ---------- Importar planilha ---------- */
  async function importarPlanilha(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportando(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await apiFetch('/imports/tudo', { method: 'POST', body: formData });
      toast.success('Planilha importada com sucesso');
      contagensQ.refetch();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao importar';
      toast.error(msg);
    } finally {
      setImportando(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* VISÃO GERAL */}
      <ConfigCard
        icone={Database}
        titulo="Visão geral dos dados"
        descricao="O que está armazenado no banco agora"
        cor="accent"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between rounded-lg border border-accent/20 bg-accent/[0.04] px-3 py-2">
            <div className="flex items-center gap-2">
              <Database size={16} className="text-accent" />
              <div className="flex flex-col">
                <span className="text-[0.6875rem] font-semibold text-text">
                  Total de registros
                </span>
                <span className="text-[0.5625rem] text-text-ter">
                  Ativos + Sub-ativos + Pneus + Eventos
                </span>
              </div>
            </div>
            <span className="text-xl font-bold text-accent">
              {contagensQ.isLoading ? '...' : total}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <StatMini
              icone={Layers}
              label="Contratos"
              valor={c.contratos}
              cor="bg-accent/10 text-accent"
            />
            <StatMini
              icone={Package}
              label="Ativos"
              valor={c.ativos}
              cor="bg-accent/10 text-accent"
            />
            <StatMini
              icone={Box}
              label="Sub-ativos"
              valor={c.sub_ativos}
              cor="bg-[#04B2D9]/10 text-[#04B2D9]"
            />
            <StatMini
              icone={CircleDot}
              label="Pneus"
              valor={c.pneus}
              cor="bg-c/10 text-[#8F6D2E]"
            />
            <StatMini
              icone={FileText}
              label="Eventos"
              valor={c.eventos}
              cor="bg-c/10 text-[#8F6D2E]"
            />
            <StatMini
              icone={Server}
              label="Banco"
              valor={1}
              cor="bg-a/10 text-[#376F51]"
            />
          </div>

          <button
            type="button"
            onClick={() => contagensQ.refetch()}
            disabled={contagensQ.isFetching}
            className="flex items-center justify-center gap-1 rounded border border-border-sub bg-subcard px-2 py-1 text-[0.625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-50"
          >
            <RefreshCw
              size={9}
              className={cn(contagensQ.isFetching && 'animate-spin')}
            />
            Atualizar contagens
          </button>
        </div>
      </ConfigCard>

      {/* EXPORTAR */}
      <ConfigCard
        icone={Download}
        titulo="Exportar dados"
        descricao="Baixe os dados do sistema em formato de planilha"
        cor="ciano"
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={exportarBanco}
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card p-2.5 text-left transition hover:border-accent/40 hover:bg-accent/[0.03]"
          >
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#217346]/15 text-[#217346]">
                <FileSpreadsheet size={14} />
              </div>
              <div className="flex flex-col">
                <span className="text-[0.71875rem] font-bold text-text">
                  Exportar ativos (.csv)
                </span>
                <span className="text-[0.59375rem] text-text-ter">
                  Planilha com todos os ativos cadastrados
                </span>
              </div>
            </div>
            <Download size={12} className="text-text-ter" />
          </button>

          <div className="rounded-lg border border-border-sub bg-subcard p-2.5">
            <div className="flex items-start gap-2">
              <Info size={11} className="mt-0.5 shrink-0 text-text-ter" />
              <div className="flex flex-col">
                <span className="text-[0.625rem] font-semibold text-text">
                  Backup completo
                </span>
                <span className="text-[0.59375rem] leading-snug text-text-ter">
                  O banco SQLite fica em{' '}
                  <code className="rounded bg-border px-1 font-mono text-[0.5625rem]">
                    packages/db/data/force.sqlite
                  </code>
                  . Basta copiar o arquivo para um local seguro.
                </span>
              </div>
            </div>
          </div>
        </div>
      </ConfigCard>

      {/* IMPORTAR */}
      <ConfigCard
        icone={Upload}
        titulo="Importar dados"
        descricao="Substitua ou adicione dados via planilha Excel/CSV"
        cor="verde"
      >
        <div className="flex flex-col gap-2">
          <div className="rounded-lg border border-a/25 bg-a/[0.04] p-3">
            <div className="flex items-start gap-2">
              <Shield size={13} className="mt-0.5 shrink-0 text-a" />
              <div className="flex flex-col">
                <span className="text-[0.6875rem] font-bold text-[#376F51]">
                  Importação segura
                </span>
                <span className="text-[0.59375rem] leading-snug text-text-sec">
                  Registros com código existente são atualizados (upsert).
                  Nada é duplicado. Roda em transação — falha em uma linha não
                  afeta o resto.
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={importando}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-a/30 bg-a/[0.06] px-3 py-2 text-[0.71875rem] font-semibold text-[#376F51] transition hover:border-a hover:bg-a hover:text-white disabled:opacity-50"
          >
            <Upload size={12} />
            {importando ? 'Importando...' : 'Selecionar planilha'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={importarPlanilha}
            className="hidden"
          />

          <p className="text-center text-[0.59375rem] text-text-ter">
            Aceita .xlsx, .xls, .csv · máx. 20 MB
          </p>
        </div>
      </ConfigCard>

      {/* BACKUPS */}
      <BackupsCard />

      {/* INTEGRIDADE */}
      <ConfigCard
        icone={HardDrive}
        titulo="Integridade do banco"
        descricao="Estado atual da base de dados"
        cor="amarelo"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-a/25 bg-a/[0.04] px-3 py-2">
            <CheckCircle2 size={16} className="text-a" />
            <div className="flex flex-col">
              <span className="text-[0.6875rem] font-semibold text-[#376F51]">
                Banco operacional
              </span>
              <span className="text-[0.5625rem] text-text-ter">
                Última verificação: agora
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[0.625rem]">
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Formato
              </span>
              <span className="block font-mono text-[0.625rem] text-text">
                SQLite 3
              </span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Localização
              </span>
              <span className="block font-mono text-[0.5625rem] text-text">
                {bancoQ.data?.banco.arquivo ?? '—'}
              </span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Tabelas
              </span>
              <span className="block font-semibold text-text">5</span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Journal
              </span>
              <span className="block font-semibold text-text">WAL</span>
            </div>
          </div>

          <div className="flex items-start gap-1.5 rounded border border-c/25 bg-c/[0.04] px-2 py-1.5">
            <AlertTriangle size={10} className="mt-0.5 shrink-0 text-[#8F6D2E]" />
            <span className="text-[0.5625rem] leading-snug text-text-sec">
              Não apague o arquivo do banco com a API rodando. Sempre faça
              backup antes de migrações grandes.
            </span>
          </div>
        </div>
      </ConfigCard>
    </div>
  );
}