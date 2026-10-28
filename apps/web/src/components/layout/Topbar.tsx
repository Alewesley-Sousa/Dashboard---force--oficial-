import { useEffect, useRef, useState } from 'react';
import { Search, Moon, Sun, Bell, HelpCircle } from 'lucide-react';
import { useThemeStore } from '@/stores/theme-store';
import { cn } from '@/lib/utils';

/* ---------- Command Palette ---------- */
type Comando = {
  id: string;
  categoria: 'Navegar' | 'Ações' | 'Configurações';
  titulo: string;
  descricao: string;
  emDev: boolean;
  executar?: () => void;
};

function useComandos() {
  const { alternar: alternarTema } = useThemeStore();
  return [
    { id: 'ir-painel', categoria: 'Navegar', titulo: 'Ir para Painel', descricao: 'Visão geral do portfólio', emDev: true },
    { id: 'ir-ativos', categoria: 'Navegar', titulo: 'Ir para Ativos', descricao: 'Lista completa de veículos', emDev: true },
    { id: 'ir-sub-ativos', categoria: 'Navegar', titulo: 'Ir para Sub-ativos', descricao: 'Itens vinculados aos ativos', emDev: true },
    { id: 'ir-pneus', categoria: 'Navegar', titulo: 'Ir para Pneus', descricao: 'Gestão de pneus', emDev: true },
    { id: 'ir-eventos', categoria: 'Navegar', titulo: 'Ir para Eventos', descricao: 'Histórico de eventos', emDev: true },
    { id: 'ir-importar', categoria: 'Navegar', titulo: 'Ir para Importar', descricao: 'Importar planilha', emDev: true },
    { id: 'tema', categoria: 'Configurações', titulo: 'Alternar tema', descricao: 'Claro / escuro', emDev: false, executar: alternarTema },
  ] satisfies Comando[];
}

/* ---------- Modal "Em desenvolvimento" ---------- */
function ModalDev({ titulo, onFechar }: { titulo: string; onFechar: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onFechar]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-sm p-5"
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div className="w-full max-w-[400px] rounded-xl border border-border bg-card p-8 pb-6 text-center shadow-[0_20px_48px_rgba(15,20,33,0.18)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
          <svg viewBox="0 0 24 24" width={28} height={28} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
          </svg>
        </div>
        <h3 className="mb-2 text-[17px] font-bold text-text">{titulo}</h3>
        <p className="mb-6 text-[12.5px] leading-relaxed text-text-sec">
          Essa funcionalidade ainda está em fase de testes e será liberada em breve.
        </p>
        <button
          type="button"
          onClick={onFechar}
          className="w-full rounded bg-accent px-4 py-2.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-accent-hover active:scale-[0.98]"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

/* ---------- Topbar ---------- */
export function Topbar() {
  const { tema, alternar } = useThemeStore();
  const comandos = useComandos();

  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const [selecionado, setSelecionado] = useState(0);
  const [modalTitulo, setModalTitulo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const filtrados = comandos.filter((c) => {
    if (!busca.trim()) return true;
    const alvo = `${c.titulo} ${c.descricao} ${c.categoria}`.toLowerCase();
    return alvo.includes(busca.toLowerCase().trim());
  });

  // atalho "/"
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement !== inputRef.current &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName ?? '')
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // fechar ao clicar fora
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  function executar(id: string) {
    const cmd = comandos.find((c) => c.id === id);
    if (!cmd) return;
    setAberto(false);
    setBusca('');
    if (cmd.executar) cmd.executar();
    else setModalTitulo(cmd.titulo);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') { inputRef.current?.blur(); setAberto(false); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelecionado((s) => Math.min(s + 1, filtrados.length - 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelecionado((s) => Math.max(s - 1, 0)); return; }
    if (e.key === 'Enter') { e.preventDefault(); const cmd = filtrados[selecionado]; if (cmd) executar(cmd.id); }
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 py-1">
      {/* Saudação */}
      <div className="min-w-0">
        <h1 className="mb-px text-[17px] font-bold tracking-tight text-text">Olá, Gestor!</h1>
        <p className="text-[11.5px] text-text-sec">Acompanhe a condição dos seus ativos por contrato</p>
      </div>

      {/* Ações */}
      <div className="flex items-center gap-2">
        {/* Busca */}
        <div ref={wrapRef} className="relative">
          <div className="flex h-8 min-w-[300px] items-center gap-2 rounded-full border border-border bg-card px-3 pl-3 focus-within:border-accent focus-within:shadow-[0_0_0_3px_var(--color-accent-ring)] transition">
            <Search size={14} className="shrink-0 text-text-ter" />
            <input
              ref={inputRef}
              type="text"
              value={busca}
              placeholder="Buscar ou ir para..."
              onChange={(e) => { setBusca(e.target.value); setAberto(true); setSelecionado(0); }}
              onFocus={() => setAberto(true)}
              onKeyDown={onKeyDown}
              className="min-w-0 flex-1 border-none bg-transparent text-xs text-text outline-none placeholder:text-text-ter"
            />
            <kbd className="hidden shrink-0 rounded border border-border-sub bg-subcard px-1 text-[10px] font-bold text-text-ter md:inline-flex">
              /
            </kbd>
          </div>

          {aberto && (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[200] max-h-[380px] overflow-y-auto rounded-lg border border-border bg-card p-2 shadow-[0_12px_32px_rgba(15,20,33,0.12)]">
              {filtrados.length === 0 && (
                <div className="px-4 py-6 text-center text-[11.5px] text-text-ter">
                  Nenhum resultado para <strong className="text-text-sec">"{busca}"</strong>
                </div>
              )}
              {filtrados.map((cmd, i) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => executar(cmd.id)}
                  onMouseEnter={() => setSelecionado(i)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded px-2 py-2 text-left transition-colors',
                    i === selecionado ? 'bg-accent-soft outline-1 -outline-offset-1 outline-accent' : 'hover:bg-accent-soft',
                  )}
                >
                  <span className="flex-1 text-xs font-medium text-text">{cmd.titulo}</span>
                  <span className="text-[10.5px] text-text-ter">{cmd.categoria}</span>
                </button>
              ))}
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

        {/* Notificações (mock, sem painel por enquanto) */}
        <button
          type="button"
          title="Notificações"
          aria-label="Notificações"
          onClick={() => setModalTitulo('Notificações')}
          className="relative flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <Bell size={15} />
          <span className="absolute -right-0.5 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full border-2 border-app bg-d px-1 text-[9px] font-bold text-white">
            1
          </span>
        </button>

        {/* Ajuda */}
        <button
          type="button"
          title="Ajuda"
          aria-label="Ajuda"
          onClick={() => setModalTitulo('Ajuda')}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
        >
          <HelpCircle size={15} />
        </button>
      </div>

      {modalTitulo && <ModalDev titulo={modalTitulo} onFechar={() => setModalTitulo(null)} />}
    </header>
  );
}