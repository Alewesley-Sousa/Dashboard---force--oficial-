import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertTriangle,
  Info,
  CheckCircle2,
  X,
  CheckCheck,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useNotifications,
  lerLidas,
  salvarLidas,
  type TipoNotificacao,
} from '@/hooks/useNotifications';

/* ============================================================
   HELPERS
   ============================================================ */

const ICONES: Record<TipoNotificacao, typeof Bell> = {
  alerta: AlertTriangle,
  aviso: AlertTriangle,
  info: Info,
  sucesso: CheckCircle2,
};

const PALETA: Record<
  TipoNotificacao,
  { bg: string; cor: string; ring: string }
> = {
  alerta: { bg: 'bg-d/12', cor: 'text-d', ring: 'ring-d/20' },
  aviso: { bg: 'bg-c/12', cor: 'text-[#8F6D2E]', ring: 'ring-c/20' },
  info: { bg: 'bg-accent/12', cor: 'text-accent', ring: 'ring-accent/20' },
  sucesso: { bg: 'bg-a/12', cor: 'text-[#376F51]', ring: 'ring-a/20' },
};

/* ============================================================
   ITEM DE NOTIFICAÇÃO
   ============================================================ */

function ItemNotificacao({
  tipo,
  titulo,
  descricao,
  tempo,
  lida,
  acao,
  onLida,
  onClickAcao,
}: {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  tempo: string;
  lida: boolean;
  acao?: { label: string; href: string };
  onLida: () => void;
  onClickAcao: () => void;
}) {
  const Icone = ICONES[tipo];
  const paleta = PALETA[tipo];

  return (
    <div
      className={cn(
        'group relative flex items-start gap-2.5 border-b border-border-sub px-3 py-2.5 transition-colors last:border-b-0',
        !lida ? 'bg-accent/[0.03]' : 'hover:bg-hover/30',
      )}
    >
      {/* Bolinha de "não lida" */}
      {!lida && (
        <span className="absolute left-1 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-accent" />
      )}

      {/* Ícone */}
      <div
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
          paleta.bg,
          paleta.cor,
          'ring-1',
          paleta.ring,
        )}
      >
        <Icone size={14} />
      </div>

      {/* Conteúdo */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate text-[0.71875rem] font-bold text-text">
            {titulo}
          </span>
          <span className="shrink-0 text-[0.5625rem] text-text-ter">{tempo}</span>
        </div>
        <p className="line-clamp-2 text-[0.65625rem] leading-snug text-text-sec">
          {descricao}
        </p>

        {acao && (
          <button
            type="button"
            onClick={onClickAcao}
            className={cn(
              'mt-1 flex w-fit items-center gap-1 rounded px-1.5 py-0.5 text-[0.59375rem] font-semibold transition',
              paleta.bg,
              paleta.cor,
              'hover:underline',
            )}
          >
            {acao.label}
            <ExternalLink size={8} />
          </button>
        )}
      </div>

      {/* Marcar como lida (hover) */}
      {!lida && (
        <button
          type="button"
          onClick={onLida}
          className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded text-text-ter opacity-0 transition hover:bg-hover hover:text-text group-hover:opacity-100"
          title="Marcar como lida"
        >
          <CheckCheck size={10} />
        </button>
      )}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function NotificationPanel() {
  const [aberto, setAberto] = useState(false);
  const [lidasLocais, setLidasLocais] = useState<Set<string>>(() => lerLidas());
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { notificacoes, carregando, refetch } = useNotifications();

  // Aplica "lidas" locais
  const notificacoesComEstado = notificacoes.map((n) => ({
    ...n,
    lida: n.lida || lidasLocais.has(n.id),
  }));

  const naoLidasEfetivo = notificacoesComEstado.filter((n) => !n.lida).length;

  // Fechar ao clicar fora
  useEffect(() => {
    if (!aberto) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [aberto]);

  // ESC fecha
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAberto(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto]);

  function marcarComoLida(id: string) {
    const novo = new Set(lidasLocais);
    novo.add(id);
    setLidasLocais(novo);
    salvarLidas(novo);
  }

  function marcarTodasLidas() {
    const novo = new Set(lidasLocais);
    notificacoesComEstado.forEach((n) => novo.add(n.id));
    setLidasLocais(novo);
    salvarLidas(novo);
  }

  function limparLidas() {
    const novo = new Set<string>();
    setLidasLocais(novo);
    salvarLidas(novo);
  }

  function abrirAcao(href: string) {
    setAberto(false);
    navigate(href);
  }

  return (
    <div ref={wrapRef} className="relative">
      {/* Botão sino */}
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        title={naoLidasEfetivo > 0 ? `${naoLidasEfetivo} não lidas` : 'Notificações'}
        aria-label="Notificações"
        aria-expanded={aberto}
        className={cn(
          'relative flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors',
          'hover:border-accent hover:bg-accent-soft hover:text-accent',
          aberto && 'border-accent bg-accent-soft text-accent',
        )}
      >
        <Bell size={15} />
        {naoLidasEfetivo > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full border-2 border-app bg-d px-1 text-[0.5625rem] font-bold text-white">
            {naoLidasEfetivo > 9 ? '9+' : naoLidasEfetivo}
          </span>
        )}
      </button>

      {/* Painel */}
      {aberto && (
        <div
          className="fixed inset-x-[2.5vw] top-[4.5rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+8px)] sm:w-[22.5rem] sm:max-w-[90vw] z-[200] flex max-h-[min(85dvh,calc(100dvh-5.5rem))] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
          style={{ animation: 'notif-drop-in 200ms ease-out' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border bg-subcard px-3 py-2">
            <div className="flex items-center gap-1.5">
              <Bell size={12} className="text-accent" />
              <span className="text-[0.71875rem] font-bold text-text">
                Notificações
              </span>
              {naoLidasEfetivo > 0 && (
                <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[0.5625rem] font-bold text-accent">
                  {naoLidasEfetivo}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={carregando}
                title="Atualizar"
                className="flex h-6 w-6 items-center justify-center rounded text-text-ter transition hover:bg-hover hover:text-text disabled:opacity-50"
              >
                <RefreshCw
                  size={10}
                  className={cn(carregando && 'animate-spin')}
                />
              </button>
              {naoLidasEfetivo > 0 && (
                <button
                  type="button"
                  onClick={marcarTodasLidas}
                  title="Marcar todas como lidas"
                  className="flex h-6 w-6 items-center justify-center rounded text-text-ter transition hover:bg-hover hover:text-text"
                >
                  <CheckCheck size={11} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setAberto(false)}
                title="Fechar"
                className="flex h-6 w-6 items-center justify-center rounded text-text-ter transition hover:bg-hover hover:text-text"
              >
                <X size={11} />
              </button>
            </div>
          </div>

          {/* Corpo */}
          <div className="min-h-0 flex-1 overflow-y-auto sm:max-h-[22.5rem] sm:flex-none">
            {carregando && notificacoes.length === 0 && (
              <div className="flex flex-col gap-1.5 p-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="h-8 w-8 animate-pulse rounded-lg bg-hover" />
                    <div className="flex-1 flex-col gap-1">
                      <div className="h-2.5 w-2/3 animate-pulse rounded bg-hover" />
                      <div className="h-2 w-full animate-pulse rounded bg-hover" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!carregando && notificacoesComEstado.length === 0 && (
              <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-a/10 text-a">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-[0.75rem] font-semibold text-text">
                    Tudo em ordem
                  </p>
                  <p className="mt-0.5 text-[0.65625rem] text-text-ter">
                    Nenhuma notificação no momento
                  </p>
                </div>
              </div>
            )}

            {!carregando &&
              notificacoesComEstado.map((n) => (
                <ItemNotificacao
                  key={n.id}
                  id={n.id}
                  tipo={n.tipo}
                  titulo={n.titulo}
                  descricao={n.descricao}
                  tempo={n.tempo}
                  lida={n.lida}
                  acao={n.acao}
                  onLida={() => marcarComoLida(n.id)}
                  onClickAcao={() => n.acao && abrirAcao(n.acao.href)}
                />
              ))}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border bg-subcard px-3 py-1.5">
            <button
              type="button"
              onClick={limparLidas}
              className="text-[0.59375rem] font-semibold text-text-ter transition hover:text-d"
            >
              Limpar lidas
            </button>
            <span className="text-[0.5625rem] text-text-ter">
              Atualiza a cada 60s
            </span>
          </div>
        </div>
      )}

      <style>{`
        @keyframes notif-drop-in {
          0% { opacity: 0; transform: translateY(-4px) scale(0.98); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}