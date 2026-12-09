import { useState } from 'react';
import {
  Info,
  Server,
  Package,
  Heart,
  Activity,
  CheckCircle2,
  XCircle,
  Loader2,
  RefreshCw,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ConfigCard } from './ConfigCard';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

const VERSAO = '1.0.0';
const BUILD_DATE = '2026-10-29';

export function TabSobre() {
  const [atualizando, setAtualizando] = useState(false);

  const healthQ = useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<{ status: string }>('/health'),
    retry: false,
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  async function refazerHealthCheck() {
    setAtualizando(true);
    await healthQ.refetch();
    setTimeout(() => setAtualizando(false), 500);
  }

  const apiOk = healthQ.isSuccess && healthQ.data?.status === 'ok';
  const apiCarregando = healthQ.isLoading || atualizando;
  const apiErro = healthQ.isError;

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* SOBRE */}
      <ConfigCard
        icone={Info}
        titulo="Sobre o FORCE"
        descricao="Sistema de gestão de ativos"
        cor="accent"
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 rounded-lg border border-accent/20 bg-accent/[0.04] p-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-white">
              <Package size={24} />
            </div>
            <div>
              <span className="block text-[0.8125rem] font-bold text-text">
                FORCE Dashboard
              </span>
              <span className="block text-[0.65625rem] text-text-sec">
                Versão {VERSAO} · Build {BUILD_DATE}
              </span>
            </div>
          </div>

          <p className="text-[0.6875rem] leading-relaxed text-text-sec">
            Sistema completo de gestão de ativos, sub-ativos, pneus, eventos e
            disponibilidade da frota. Desenvolvido para substituir planilhas
            manuais e centralizar o controle patrimonial.
          </p>

          <div className="grid grid-cols-2 gap-2 text-[0.625rem]">
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Frontend
              </span>
              <span className="block font-semibold text-text">React 19 + Vite</span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Backend
              </span>
              <span className="block font-semibold text-text">Hono + Drizzle</span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Banco
              </span>
              <span className="block font-semibold text-text">SQLite</span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                UI
              </span>
              <span className="block font-semibold text-text">Tailwind CSS</span>
            </div>
          </div>
        </div>
      </ConfigCard>

      {/* HEALTHCHECK DA API */}
      <ConfigCard
        icone={Server}
        titulo="Status do servidor"
        descricao="Verifica se a API está respondendo"
        cor={apiOk ? 'verde' : apiErro ? 'amarelo' : 'ciano'}
      >
        <div className="flex flex-col gap-2">
          <div
            className={cn(
              'flex items-center gap-2 rounded-lg border p-3',
              apiOk
                ? 'border-a/30 bg-a/[0.04]'
                : apiErro
                  ? 'border-d/30 bg-d/[0.04]'
                  : 'border-border-sub bg-subcard',
            )}
          >
            <div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                apiOk
                  ? 'bg-a/20 text-[#376F51]'
                  : apiErro
                    ? 'bg-d/20 text-d'
                    : 'bg-subcard text-text-ter',
              )}
            >
              {apiCarregando ? (
                <Loader2 size={16} className="animate-spin" />
              ) : apiOk ? (
                <CheckCircle2 size={16} />
              ) : (
                <XCircle size={16} />
              )}
            </div>
            <div className="flex flex-col">
              <span
                className={cn(
                  'text-[0.75rem] font-bold',
                  apiOk
                    ? 'text-[#376F51]'
                    : apiErro
                      ? 'text-d'
                      : 'text-text',
                )}
              >
                {apiCarregando
                  ? 'Verificando...'
                  : apiOk
                    ? 'API online'
                    : 'API offline'}
              </span>
              <span className="text-[0.59375rem] text-text-ter">
                {apiOk
                  ? 'Todos os serviços respondendo'
                  : apiErro
                    ? 'Não foi possível conectar ao servidor'
                    : 'Aguardando resposta'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[0.625rem]">
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Endpoint
              </span>
              <span className="block truncate font-mono text-[0.59375rem] text-text">
                /health
              </span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                Última verificação
              </span>
              <span className="block font-semibold text-text">
                {healthQ.dataUpdatedAt
                  ? new Date(healthQ.dataUpdatedAt).toLocaleTimeString('pt-BR')
                  : '—'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={refazerHealthCheck}
            disabled={apiCarregando}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
          >
            <RefreshCw
              size={11}
              className={cn(atualizando && 'animate-spin')}
            />
            Verificar novamente
          </button>
        </div>
      </ConfigCard>

      {/* CRÉDITOS */}
      <ConfigCard
        icone={Heart}
        titulo="Sobre o projeto"
        descricao="Informações técnicas e créditos"
        cor="amarelo"
      >
        <div className="flex flex-col gap-2 text-[0.6875rem] leading-relaxed text-text-sec">
          <p>
            O FORCE Dashboard foi construído com foco em <strong className="text-text">manutenibilidade</strong>,{' '}
            <strong className="text-text">tipagem forte</strong> e{' '}
            <strong className="text-text">separação de responsabilidades</strong>.
          </p>
          <p>
            Cada módulo do sistema (ativos, sub-ativos, pneus, eventos) tem sua
            própria estrutura de componentes, hooks e tipos, permitindo evolução
            independente.
          </p>

          <div className="mt-1 flex flex-wrap gap-1">
            {[
              'React 19',
              'TypeScript',
              'Vite',
              'Tailwind',
              'Hono',
              'Drizzle',
              'SQLite',
              'Zustand',
              'TanStack Query',
              'Chart.js',
            ].map((tech) => (
              <span
                key={tech}
                className="rounded-full bg-subcard px-2 py-0.5 text-[0.5625rem] font-semibold text-text-sec"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </ConfigCard>

      {/* ATALHOS */}
      <ConfigCard
        icone={Activity}
        titulo="Atalhos úteis"
        descricao="Acesso rápido a recursos do sistema"
        cor="ciano"
      >
        <div className="flex flex-col gap-1.5">
          <AtalhoLink
            label="API Documentation"
            desc="Explorar os endpoints da API"
            href={`${BASE}api/docs`}
            externo
          />
          <AtalhoLink
            label="Importar dados"
            desc="Enviar planilha Excel ou CSV"
            href={`${BASE}importar`}
          />
          <AtalhoLink
            label="Lixeira"
            desc="Restaurar itens excluídos"
            href={`${BASE}lixeira`}
          />
          <AtalhoLink
            label="Dashboard"
            desc="Voltar à visão geral"
            href={BASE}
          />
        </div>
      </ConfigCard>
    </div>
  );
}

// Links comuns (<a>) não passam pelo roteador: precisam do prefixo do subcaminho.
const BASE = import.meta.env.BASE_URL;

function AtalhoLink({
  label,
  desc,
  href,
  externo,
}: {
  label: string;
  desc: string;
  href: string;
  externo?: boolean;
}) {
  return (
    <a
      href={href}
      target={externo ? '_blank' : undefined}
      rel={externo ? 'noopener noreferrer' : undefined}
      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 transition hover:border-accent/40 hover:bg-accent/[0.03]"
    >
      <div className="flex flex-col">
        <span className="text-[0.6875rem] font-semibold text-text">{label}</span>
        <span className="text-[0.59375rem] text-text-ter">{desc}</span>
      </div>
      {externo ? (
        <ExternalLink size={11} className="text-text-ter" />
      ) : (
        <ArrowRight size={11} className="text-text-ter" />
      )}
    </a>
  );
}