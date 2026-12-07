import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Pin } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMenuStore } from '@/stores/menu-store';
import { useEhAdmin } from '@/features/auth/hooks/useAuth';
import logoForce from '@/assets/logo-force.png';

/* ============================================================
   NAVEGAÇÃO — dividida em grupos para melhor hierarquia visual
   ============================================================ */

type ItemNav = {
  rota: string;
  label: string;
  icone: React.ReactNode;
};

const ITENS_PRINCIPAIS: ItemNav[] = [
  {
    rota: '/',
    label: 'Painel',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    ),
  },
  {
    rota: '/ativos',
    label: 'Ativos',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 21h18" /><path d="M5 21V7l8-4v18" /><path d="M19 21V11l-6-4" />
        <path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
      </svg>
    ),
  },
  {
    rota: '/sub-ativos',
    label: 'Sub-ativos',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
        <path d="M6.5 10v4a2 2 0 0 0 2 2h9" /><path d="M17.5 14V10a2 2 0 0 0-2-2h-9" />
      </svg>
    ),
  },
  {
    rota: '/pneus',
    label: 'Pneus',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" />
        <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      </svg>
    ),
  },
  {
    rota: '/eventos',
    label: 'Eventos',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" /><path d="M9 13h6M9 17h6" />
      </svg>
    ),
  },
  {
    rota: '/alertas',
    label: 'Alertas',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    ),
  },
];

const ITENS_ADMIN: ItemNav[] = [
  {
    rota: '/usuarios',
    label: 'Usuários',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    rota: '/auditoria',
    label: 'Auditoria',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="16" y2="17" />
      </svg>
    ),
  },
];

const ITENS_UTILIDADES: ItemNav[] = [
  {
    rota: '/importar',
    label: 'Importar',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
      </svg>
    ),
  },
  {
    rota: '/sincronizacao',
    label: 'Sincronização',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12a9 9 0 0 0-15-6.7L3 8" /><path d="M3 3v5h5" />
        <path d="M3 12a9 9 0 0 0 15 6.7L21 16" /><path d="M16 16h5v5" />
      </svg>
    ),
  },
  {
    rota: '/lixeira',
    label: 'Lixeira',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <path d="M10 11v6M14 11v6" />
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      </svg>
    ),
  },
  {
    rota: '/configuracoes',
    label: 'Configurações',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

/* ============================================================
   COMPONENTE AUXILIAR: ITEM DE NAVEGAÇÃO
   ============================================================ */

function ItemSidebar({ item }: { item: ItemNav }) {
  return (
    <NavLink
      to={item.rota}
      end={item.rota === '/'}
      title={item.label}
      className={({ isActive }) =>
        cn(
          'flex items-center justify-center group-hover:justify-start expandida:justify-start',
          'gap-2 px-2 h-11 rounded w-full lg:h-9',
          'text-text-sec text-xs font-medium whitespace-nowrap',
          'transition-colors duration-150',
          isActive
            ? 'bg-accent text-white hover:bg-accent-hover'
            : 'hover:bg-hover hover:text-text',
        )
      }
    >
      <span className="w-[22px] h-[22px] shrink-0 flex items-center justify-center [&_svg]:w-[15px] [&_svg]:h-[15px]">
        {item.icone}
      </span>
      <span className="opacity-0 max-w-0 overflow-hidden translate-x-[-6px] group-hover:opacity-100 group-hover:max-w-[200px] group-hover:translate-x-0 expandida:opacity-100 expandida:max-w-[200px] expandida:translate-x-0 transition-all duration-200 whitespace-nowrap">
        {item.label}
      </span>
    </NavLink>
  );
}

/* ============================================================
   COMPONENTE AUXILIAR: SEPARADOR
   ============================================================ */

function SeparadorSidebar() {
  return (
    <div
      className="w-full h-px bg-border-sub my-1 opacity-0 max-h-0 group-hover:opacity-100 group-hover:max-h-2 expandida:opacity-100 expandida:max-h-2 transition-all duration-200"
      aria-hidden="true"
    />
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function Sidebar() {
  const [pinned, setPinned] = useState(false);
  const aberto = useMenuStore((m) => m.aberto);
  const fecharMenu = useMenuStore((m) => m.fechar);
  const { pathname } = useLocation();
  const ehAdmin = useEhAdmin();

  // Gaveta (mobile): classe no body, fecha ao navegar e ao crescer para o desktop
  useEffect(() => {
    document.body.classList.toggle('menu-aberto', aberto);
    return () => document.body.classList.remove('menu-aberto');
  }, [aberto]);

  useEffect(() => {
    fecharMenu();
  }, [pathname, fecharMenu]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 64rem)');
    const onChange = () => {
      if (mq.matches) fecharMenu();
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [fecharMenu]);

  useEffect(() => {
    if (pinned) document.body.classList.add('sidebar-pinned');
    else document.body.classList.remove('sidebar-pinned');
    return () => document.body.classList.remove('sidebar-pinned');
  }, [pinned]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinned(false);
        fecharMenu();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fecharMenu]);

  return (
    <>
    {/* Fundo escurecido da gaveta (só abaixo de lg) */}
    <div
      aria-hidden="true"
      onClick={fecharMenu}
      className={cn(
        'fixed inset-0 z-[99] bg-black/50 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden',
        aberto ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    />
    <aside
      aria-label="Navegação principal"
      className={cn(
        'group fixed inset-y-3 left-3 lg:left-[var(--spacing-sidebar-margin)] lg:top-[var(--spacing-sidebar-margin)] lg:bottom-[var(--spacing-sidebar-margin)]',
        // Mobile/tablet: gaveta que desliza; ≥ lg: barra fina que expande no hover
        'w-[min(80vw,var(--spacing-sidebar-expanded))] lg:w-[var(--spacing-sidebar-w)] lg:hover:w-[var(--spacing-sidebar-expanded)] lg:expandida:w-[var(--spacing-sidebar-expanded)]',
        aberto ? 'translate-x-0' : '-translate-x-[calc(100%+1rem)] lg:translate-x-0',
        'bg-sidebar rounded-xl shadow-lg z-[100] overflow-hidden',
        'flex flex-col items-center p-3 px-2 gap-3',
        'transition-[width,translate] duration-300 ease-out',
      )}
    >
      {/* Logo */}
      <div className="flex w-full items-center justify-center group-hover:justify-start expandida:justify-start px-1 shrink-0 transition-[justify-content] duration-200">
        <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded overflow-hidden">
          <img src={logoForce} alt="FORCE" className="w-full h-full object-contain" />
        </div>
        <span className="ml-2 text-[0.8125rem] font-bold tracking-[0.1em] text-text whitespace-nowrap opacity-0 max-w-0 overflow-hidden translate-x-[-6px] group-hover:opacity-100 group-hover:max-w-[200px] group-hover:translate-x-0 expandida:opacity-100 expandida:max-w-[200px] expandida:translate-x-0 transition-all duration-200">
          FORCE
        </span>
      </div>

      {/* Pin */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setPinned((p) => !p);
        }}
        title={pinned ? 'Desafixar sidebar' : 'Fixar sidebar aberta'}
        aria-label="Fixar sidebar"
        className={cn(
          'absolute top-3 right-2 hidden h-[22px] w-[22px] rounded-full lg:flex',
          'items-center justify-center',
          'opacity-0 scale-75 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto expandida:opacity-100 expandida:scale-100 expandida:pointer-events-auto',
          'transition-all duration-200',
          pinned ? 'bg-accent text-white' : 'bg-hover text-text-sec hover:bg-accent hover:text-white',
        )}
      >
        <Pin size={11} className={cn(pinned && 'rotate-45')} />
      </button>

      {/* Navegação principal */}
      <nav className="flex flex-col gap-0.5 w-full flex-1 overflow-hidden">
        {ITENS_PRINCIPAIS.map((item) => (
          <ItemSidebar key={item.rota} item={item} />
        ))}

        {/* Separador entre principal e utilidades */}
        <SeparadorSidebar />

        {/* Navegação de utilidades (Importar, Lixeira) */}
        {ITENS_UTILIDADES.map((item) => (
          <ItemSidebar key={item.rota} item={item} />
        ))}

        {ehAdmin && ITENS_ADMIN.map((item) => (
          <ItemSidebar key={item.rota} item={item} />
        ))}
      </nav>

      <div className="flex flex-col gap-0.5 w-full mt-auto pt-3 border-t border-border-sub shrink-0" />
    </aside>
    </>
  );
}