import { useEffect, useState } from 'react';
import {
  Server, Activity, CheckCircle2, XCircle, Loader2, RefreshCw,
  Clock, Zap, AlertTriangle, ExternalLink, Plug, Wifi, Database,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ConfigCard } from './ConfigCard';
import { ApiDocs } from '@/features/api-docs/components/ApiDocs';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

type LogEntry = {
  id: string;
  timestamp: Date;
  status: number;
  ms: number;
  endpoint: string;
};

async function medirLatencia(): Promise<{ ms: number; status: number }> {
  const inicio = performance.now();
  try {
    await apiFetch<{ status: string }>('/health');
    return { ms: Math.round(performance.now() - inicio), status: 200 };
  } catch (err: any) {
    return { ms: Math.round(performance.now() - inicio), status: err?.status ?? 500 };
  }
}

export function TabApi() {
  const [testando, setTestando] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [view, setView] = useState<'main' | 'docs'>('main');
  // Painel que já saiu de cena: depois do slide ele deixa de ocupar altura
  // (senão o painel visível esticava até a altura do outro, como a lista de 60 rotas).
  const [oculto, setOculto] = useState<'main' | 'docs' | null>('docs');

  useEffect(() => {
    setOculto(null); // durante o slide os dois aparecem
    const t = setTimeout(() => setOculto(view === 'docs' ? 'main' : 'docs'), 320);
    return () => clearTimeout(t);
  }, [view]);

  const healthQ = useQuery({
    queryKey: ['api-health'],
    queryFn: () => apiFetch<{ status: string }>('/health'),
    retry: false,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });

  const latenciaQ = useQuery({
    queryKey: ['api-latencia'],
    queryFn: medirLatencia,
    retry: false,
    staleTime: 10_000,
  });

  const apiOk = healthQ.isSuccess && healthQ.data?.status === 'ok';
  const apiErro = healthQ.isError;

  async function testarAgora() {
    setTestando(true);
    try {
      const res = await medirLatencia();
      const novoLog: LogEntry = {
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date(),
        status: res.status,
        ms: res.ms,
        endpoint: 'GET /health',
      };
      setLogs((l) => [novoLog, ...l].slice(0, 20));
      await healthQ.refetch();
      await latenciaQ.refetch();
    } finally {
      setTestando(false);
    }
  }

  const endpointBase =
    (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3001';

  return (
    // Container com overflow-hidden para o slide
    <div className="overflow-hidden">
      <div
        className="flex w-[200%] items-start transition-transform duration-300 ease-out"
        style={{ transform: view === 'docs' ? 'translateX(-50%)' : 'translateX(0)' }}
      >
        {/* ───────── PAINEL 1: conteúdo atual ───────── */}
        <div
          className={cn(
            'w-1/2 shrink-0 grid grid-cols-1 gap-3 pr-3 lg:grid-cols-2',
            oculto === 'main' && 'h-0 overflow-hidden',
          )}
          inert={oculto === 'main'}
        >
          {/* STATUS */}
          <ConfigCard
            icone={Server}
            titulo="Status da API"
            descricao="Estado atual do servidor backend"
            cor={apiOk ? 'verde' : apiErro ? 'amarelo' : 'ciano'}
          >
            <div className="flex flex-col gap-2">
              <div
                className={cn(
                  'flex items-center gap-2 rounded-lg border p-3',
                  apiOk ? 'border-a/30 bg-a/[0.04]'
                    : apiErro ? 'border-d/30 bg-d/[0.04]'
                    : 'border-border-sub bg-subcard',
                )}
              >
                <div
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-lg',
                    apiOk ? 'bg-a/20 text-[#376F51]'
                      : apiErro ? 'bg-d/20 text-d'
                      : 'bg-subcard text-text-ter',
                  )}
                >
                  {healthQ.isLoading || testando ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : apiOk ? (
                    <CheckCircle2 size={18} />
                  ) : (
                    <XCircle size={18} />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'text-[0.75rem] font-bold',
                      apiOk ? 'text-[#376F51]' : apiErro ? 'text-d' : 'text-text',
                    )}
                  >
                    {healthQ.isLoading || testando
                      ? 'Verificando...'
                      : apiOk ? 'API online' : 'API offline'}
                  </span>
                  <span className="truncate text-[0.59375rem] text-text-ter">{endpointBase}</span>
                </div>
                {latenciaQ.data && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[0.5625rem] font-bold',
                      latenciaQ.data.ms < 200 ? 'bg-a/15 text-[#376F51]'
                        : latenciaQ.data.ms < 500 ? 'bg-c/15 text-[#8F6D2E]'
                        : 'bg-d/15 text-d',
                    )}
                  >
                    {latenciaQ.data.ms} ms
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={testarAgora}
                disabled={testando}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
              >
                <RefreshCw size={11} className={cn(testando && 'animate-spin')} />
                {testando ? 'Testando...' : 'Testar agora'}
              </button>

              <div className="grid grid-cols-2 gap-2 text-[0.625rem]">
                <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
                  <span className="flex items-center gap-1 text-[0.5625rem] uppercase tracking-wider text-text-ter">
                    <Wifi size={8} /> Endpoint
                  </span>
                  <span className="block truncate font-mono text-[0.59375rem] text-text">/api/health</span>
                </div>
                <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
                  <span className="flex items-center gap-1 text-[0.5625rem] uppercase tracking-wider text-text-ter">
                    <Clock size={8} /> Última checagem
                  </span>
                  <span className="block text-[0.59375rem] font-semibold text-text">
                    {healthQ.dataUpdatedAt
                      ? new Date(healthQ.dataUpdatedAt).toLocaleTimeString('pt-BR')
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </ConfigCard>

          {/* ENDPOINTS */}
          <ConfigCard
            icone={Plug}
            titulo="Endpoints disponíveis"
            descricao="Rotas principais da API"
            cor="accent"
          >
            <div className="flex flex-col gap-1 rounded-lg border border-border-sub bg-subcard p-2 font-mono text-[0.625rem]">
              {[
                { metodo: 'GET', rota: '/ativos', desc: 'Listar ativos' },
                { metodo: 'GET', rota: '/sub-ativos', desc: 'Listar sub-ativos' },
                { metodo: 'GET', rota: '/pneus', desc: 'Listar pneus' },
                { metodo: 'GET', rota: '/eventos', desc: 'Listar eventos' },
                { metodo: 'GET', rota: '/dashboard/kpis', desc: 'KPIs agregados' },
                { metodo: 'POST', rota: '/imports/tudo', desc: 'Importar planilha' },
                { metodo: 'GET', rota: '/health', desc: 'Healthcheck' },
              ].map((ep, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 border-b border-border-sub py-0.5 last:border-b-0"
                >
                  <span
                    className={cn(
                      'w-10 rounded px-1 text-center text-[0.53125rem] font-bold',
                      ep.metodo === 'GET' ? 'bg-a/15 text-[#376F51]' : 'bg-accent/15 text-accent',
                    )}
                  >
                    {ep.metodo}
                  </span>
                  <span className="flex-1 truncate text-text">{ep.rota}</span>
                  <span className="shrink-0 text-[0.5625rem] text-text-ter">{ep.desc}</span>
                </div>
              ))}
            </div>

            {/* BOTÃO → abre docs no painel 2 */}
            <button
              type="button"
              onClick={() => setView('docs')}
              className="flex items-center justify-center gap-1 rounded border border-border bg-card px-2 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:border-accent hover:text-accent"
            >
              <ExternalLink size={10} />
              Ver documentação completa
            </button>
          </ConfigCard>

          {/* LOGS */}
          <ConfigCard
            icone={Activity}
            titulo="Logs da sessão"
            descricao="Últimas chamadas feitas por esta aba"
            cor="ciano"
          >
            <div className="flex flex-col gap-1">
              {logs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border-sub bg-subcard p-4 text-center">
                  <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-subcard">
                    <Zap size={14} className="text-text-ter" />
                  </div>
                  <p className="text-[0.65625rem] text-text-ter">
                    Nenhum log ainda. Clique em "Testar agora" para gerar.
                  </p>
                </div>
              ) : (
                <div className="max-h-[200px] overflow-y-auto rounded border border-border-sub bg-subcard">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center gap-2 border-b border-border-sub px-2 py-1 font-mono text-[0.59375rem] last:border-b-0"
                    >
                      <span className="text-text-ter">
                        {log.timestamp.toLocaleTimeString('pt-BR')}
                      </span>
                      <span
                        className={cn(
                          'rounded px-1 text-[0.53125rem] font-bold',
                          log.status < 400 ? 'bg-a/15 text-[#376F51]' : 'bg-d/15 text-d',
                        )}
                      >
                        {log.status}
                      </span>
                      <span className="flex-1 truncate text-text">{log.endpoint}</span>
                      <span className="text-accent">{log.ms}ms</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </ConfigCard>

          {/* INFRA */}
          <ConfigCard
            icone={Database}
            titulo="Infraestrutura"
            descricao="Stack técnica do backend"
            cor="verde"
          >
            <div className="grid grid-cols-2 gap-2 text-[0.625rem]">
              {[
                { k: 'Framework', v: 'Hono 4.x' },
                { k: 'ORM', v: 'Drizzle 0.31' },
                { k: 'Banco', v: 'SQLite 3' },
                { k: 'Validação', v: 'Zod' },
                { k: 'Runtime', v: 'Node 20' },
                { k: 'Porta', v: '3001' },
              ].map((item) => (
                <div
                  key={item.k}
                  className="rounded border border-border-sub bg-subcard px-2 py-1.5"
                >
                  <span className="block text-[0.5625rem] uppercase tracking-wider text-text-ter">
                    {item.k}
                  </span>
                  <span className="block font-semibold text-text">{item.v}</span>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-1.5 rounded border border-c/25 bg-c/[0.04] px-2 py-1.5">
              <AlertTriangle size={10} className="mt-0.5 shrink-0 text-[#8F6D2E]" />
              <span className="text-[0.5625rem] leading-snug text-text-sec">
                Não é recomendado expor a API na internet sem autenticação.
              </span>
            </div>
          </ConfigCard>
        </div>

        {/* ───────── PAINEL 2: documentação ───────── */}
        <div className={cn('w-1/2 shrink-0', oculto === 'docs' && 'h-0 overflow-hidden')} inert={oculto === 'docs'}>
          <ApiDocs onVoltar={() => setView('main')} />
        </div>
      </div>
    </div>
  );
}