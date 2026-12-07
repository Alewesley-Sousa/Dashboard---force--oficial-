import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Moon,
  ScrollText,
  Users,
  Sun,
  HelpCircle,
  Home,
  Package,
  Box,
  CircleDot,
  FileText,
  Upload,
  Trash2,
  Settings,
  ChevronRight,
  BellRing,
  RefreshCw,
  Menu,
} from 'lucide-react';
import { useThemeStore } from '@/stores/theme-store';
import { useMenuStore } from '@/stores/menu-store';
import { NotificationPanel } from './NotificationPanel';
import { MenuUsuario } from './MenuUsuario';
import { useEhAdmin } from '@/features/auth/hooks/useAuth';
import { cn } from '@/lib/utils';

/* ============================================================
   TIPOS
   ============================================================ */

type Comando = {
  id: string;
  categoria: 'Navegar' | 'Ações' | 'Configurações';
  titulo: string;
  descricao: string;
  icone: typeof Home;
  rota?: string;
  executar?: () => void;
  atalho?: string[];
};

/* ============================================================
   HOOK DE COMANDOS
   ============================================================ */

function useComandos(): Comando[] {
  const { alternar: alternarTema } = useThemeStore();
  const ehAdmin = useEhAdmin();

  const admin: Comando[] = ehAdmin
    ? [
        { id: 'ir-usuarios', categoria: 'Configurações', titulo: 'Ir para Usuários', descricao: 'Contas e perfis de acesso', icone: Users, rota: '/usuarios' },
        { id: 'ir-auditoria', categoria: 'Configurações', titulo: 'Ir para Auditoria', descricao: 'Quem fez o quê, quando e de onde', icone: ScrollText, rota: '/auditoria' },
      ]
    : [];

  return [
    {
      id: 'ir-painel',
      categoria: 'Navegar',
      titulo: 'Ir para Painel',
      descricao: 'Visão geral do portfólio',
      icone: Home,
      rota: '/',
      atalho: ['G', 'P'],
    },
    {
      id: 'ir-ativos',
      categoria: 'Navegar',
      titulo: 'Ir para Ativos',
      descricao: 'Lista completa de veículos',
      icone: Package,
      rota: '/ativos',
      atalho: ['G', 'A'],
    },
    {
      id: 'ir-sub-ativos',
      categoria: 'Navegar',
      titulo: 'Ir para Sub-ativos',
      descricao: 'Itens vinculados aos ativos',
      icone: Box,
      rota: '/sub-ativos',
      atalho: ['G', 'S'],
    },
    {
      id: 'ir-pneus',
      categoria: 'Navegar',
      titulo: 'Ir para Pneus',
      descricao: 'Gestão de pneus por eixo',
      icone: CircleDot,
      rota: '/pneus',
      atalho: ['G', 'N'],
    },
    {
      id: 'ir-eventos',
      categoria: 'Navegar',
      titulo: 'Ir para Eventos',
      descricao: 'Histórico de eventos',
      icone: FileText,
      rota: '/eventos',
      atalho: ['G', 'E'],
    },
    {
      id: 'ir-importar',
      categoria: 'Ações',
      titulo: 'Importar planilha',
      descricao: 'Upload de Excel ou CSV',
      icone: Upload,
      rota: '/importar',
    },
    {
      id: 'ir-alertas',
      categoria: 'Ações',
      titulo: 'Abrir Central de alertas',
      descricao: 'Itens que seus alertas estão pegando',
      icone: BellRing,
      rota: '/alertas',
    },
    {
      id: 'ir-sincronizacao',
      categoria: 'Ações',
      titulo: 'Abrir Sincronização',
      descricao: 'Itens ausentes e mudanças pendentes da planilha',
      icone: RefreshCw,
      rota: '/sincronizacao',
    },
    {
      id: 'ir-lixeira',
      categoria: 'Ações',
      titulo: 'Abrir Lixeira',
      descricao: 'Restaurar itens excluídos',
      icone: Trash2,
      rota: '/lixeira',
    },
    {
      id: 'ir-configuracoes',
      categoria: 'Configurações',
      titulo: 'Ir para Configurações',
      descricao: 'Sistema, constantes, backup',
      icone: Settings,
      rota: '/configuracoes',
    },
    {
      id: 'tema',
      categoria: 'Configurações',
      titulo: 'Alternar tema',
      descricao: 'Claro / escuro',
      icone: Sun,
      executar: alternarTema,
      atalho: ['T'],
    },
    ...admin,
  ];
}

/* ============================================================
   COMPONENTE
   ============================================================ */

export function Topbar() {
  const { tema, alternar } = useThemeStore();
  const comandos = useComandos();
  const navigate = useNavigate();

  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const [selecionado, setSelecionado] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const filtrados = comandos.filter((c) => {
    if (!busca.trim()) return true;
    const alvo = `${c.titulo} ${c.descricao} ${c.categoria}`.toLowerCase();
    return alvo.includes(busca.toLowerCase().trim());
  });

  /* ---------- Atalho "/" ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement !== inputRef.current &&
        !['INPUT', 'TEXTAREA'].includes(
          document.activeElement?.tagName ?? '',
        )
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* ---------- Atalho "g" seguido de tecla (navegação rápida) ---------- */
  useEffect(() => {
    let ultimaTecla: string | null = null;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName ?? ''))
        return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (ultimaTecla === 'g') {
        const mapa: Record<string, string> = {
          p: '/',
          a: '/ativos',
          s: '/sub-ativos',
          n: '/pneus',
          e: '/eventos',
          c: '/configuracoes',
          l: '/lixeira',
        };
        const rota = mapa[e.key.toLowerCase()];
        if (rota) {
          e.preventDefault();
          navigate(rota);
        }
        ultimaTecla = null;
        if (timeout) clearTimeout(timeout);
        return;
      }

      if (e.key.toLowerCase() === 'g') {
        ultimaTecla = 'g';
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => {
          ultimaTecla = null;
        }, 1000);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (timeout) clearTimeout(timeout);
    };
  }, [navigate]);

  /* ---------- Fechar ao clicar fora ---------- */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function executar(id: string) {
    const cmd = comandos.find((c) => c.id === id);
    if (!cmd) return;

    setAberto(false);
    setBusca('');

    if (cmd.executar) {
      cmd.executar();
    } else if (cmd.rota) {
      navigate(cmd.rota);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      inputRef.current?.blur();
      setAberto(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelecionado((s) => Math.min(s + 1, filtrados.length - 1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelecionado((s) => Math.max(s - 1, 0));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const cmd = filtrados[selecionado];
      if (cmd) executar(cmd.id);
    }
  }

  const emPainel = useLocation().pathname === '/';
  const abrirMenu = useMenuStore((m) => m.abrir);

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-1">
      <div className="flex min-w-0 items-center gap-2">
        {/* Abre a gaveta de navegação (só abaixo de lg) */}
        <button
          type="button"
          onClick={abrirMenu}
          aria-label="Abrir menu"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-text-sec transition hover:bg-hover hover:text-text lg:hidden"
        >
          <Menu size={18} />
        </button>

        {/* Saudação: só no Painel; nas demais telas o título da página já situa o usuário */}
        {emPainel && (
          <div className="min-w-0">
            <h1 className="mb-px text-[1.0625rem] font-bold tracking-tight text-text">
              Olá, Gestor!
            </h1>
            <p className="hidden text-[0.71875rem] text-text-sec sm:block">
              Acompanhe a condição dos seus ativos por contrato
            </p>
          </div>
        )}
      </div>

      {/* Ações */}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        {/* Busca / Command Palette */}
        <div ref={wrapRef} className="relative min-w-0 flex-1 sm:max-w-[22rem]">
          <div className="flex h-8 w-full min-w-0 items-center gap-2 rounded-full border border-border bg-card px-3 pl-3 transition focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-ring)]">
            <Search size={14} className="shrink-0 text-text-ter" />
            <input
              ref={inputRef}
              type="text"
              value={busca}
              placeholder="Buscar ou ir para..."
              onChange={(e) => {
                setBusca(e.target.value);
                setAberto(true);
                setSelecionado(0);
              }}
              onFocus={() => setAberto(true)}
              onKeyDown={onKeyDown}
              className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
            />
            <kbd className="hidden shrink-0 rounded border border-border-sub bg-subcard px-1 text-[0.625rem] font-bold text-text-ter md:inline-flex">
              /
            </kbd>
          </div>

          {aberto && (
            <div className="fixed inset-x-[2.5vw] top-[4.5rem] z-[200] max-h-[min(26.25rem,calc(100dvh-6rem))] overflow-y-auto rounded-lg sm:absolute sm:inset-x-0 sm:top-[calc(100%+8px)] sm:max-h-[26.25rem] border border-border bg-card p-1.5 shadow-[0_12px_32px_rgba(15,20,33,0.12)]">
              {filtrados.length === 0 && (
                <div className="px-4 py-6 text-center text-[0.71875rem] text-text-ter">
                  Nenhum resultado para{' '}
                  <strong className="text-text-sec">"{busca}"</strong>
                </div>
              )}

              {filtrados.length > 0 &&
                (() => {
                  // Agrupa por categoria
                  const grupos = new Map<string, typeof filtrados>();
                  filtrados.forEach((c) => {
                    if (!grupos.has(c.categoria)) grupos.set(c.categoria, []);
                    grupos.get(c.categoria)!.push(c);
                  });

                  let indexGlobal = 0;
                  return Array.from(grupos.entries()).map(([cat, itens]) => (
                    <div key={cat} className="mb-1 last:mb-0">
                      <div className="px-2 py-1 text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                        {cat}
                      </div>
                      {itens.map((cmd) => {
                        const idx = indexGlobal++;
                        const ativo = idx === selecionado;
                        const Icone = cmd.icone;

                        return (
                          <button
                            key={cmd.id}
                            type="button"
                            onClick={() => executar(cmd.id)}
                            onMouseEnter={() => setSelecionado(idx)}
                            className={cn(
                              'flex w-full items-center gap-2 rounded px-2 py-2.5 text-left transition-colors sm:py-1.5',
                              ativo
                                ? 'bg-accent-soft outline outline-1 -outline-offset-1 outline-accent/40'
                                : 'hover:bg-accent-soft/50',
                            )}
                          >
                            <div
                              className={cn(
                                'flex h-6 w-6 shrink-0 items-center justify-center rounded transition',
                                ativo
                                  ? 'bg-accent text-white'
                                  : 'bg-subcard text-text-ter',
                              )}
                            >
                              <Icone size={11} />
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate text-[0.71875rem] font-semibold text-text">
                                {cmd.titulo}
                              </span>
                              <span className="truncate text-[0.59375rem] text-text-ter">
                                {cmd.descricao}
                              </span>
                            </div>
                            {cmd.atalho && (
                              <div className="hidden shrink-0 items-center gap-0.5 sm:flex">
                                {cmd.atalho.map((k, j) => (
                                  <kbd
                                    key={j}
                                    className="rounded border border-border-sub bg-subcard px-1 text-[0.5625rem] font-bold text-text-ter"
                                  >
                                    {k}
                                  </kbd>
                                ))}
                              </div>
                            )}
                            <ChevronRight
                              size={10}
                              className={cn(
                                'shrink-0 transition',
                                ativo
                                  ? 'translate-x-0 text-accent opacity-100'
                                  : '-translate-x-1 opacity-0',
                              )}
                            />
                          </button>
                        );
                      })}
                    </div>
                  ));
                })()}
            </div>
          )}
        </div>

        {/* Tema */}
        <button
          type="button"
          onClick={alternar}
          title="Alternar tema"
          aria-label="Alternar tema"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          {tema === 'escuro' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notificações */}
        <NotificationPanel />

        {/* Ajuda */}
        <button
          type="button"
          title="Ajuda"
          aria-label="Ajuda"
          onClick={() => navigate('/configuracoes')}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <HelpCircle size={15} />
        </button>

        {/* Usuário */}
        <MenuUsuario />
      </div>
    </header>
  );
}