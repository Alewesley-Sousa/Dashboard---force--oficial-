import { useEffect, useRef, useState } from 'react';
import { KeyRound, LogOut, User, X } from 'lucide-react';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { FormTrocarSenha } from '@/features/auth/components/FormTrocarSenha';
import { ROTULO_PERFIL, useLogout, useUsuario } from '@/features/auth/hooks/useAuth';

/** Botão redondo da Topbar: mostra quem está logado, troca de senha e sair. */
export function MenuUsuario() {
  const usuario = useUsuario();
  const sair = useLogout();
  const [aberto, setAberto] = useState(false);
  const [senhaAberta, setSenhaAberta] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [aberto]);

  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-text hover:bg-hover pointer-coarse:min-h-11';

  return (
    <div ref={raiz} className="relative">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        title={usuario.nome}
        aria-label="Menu do usuário"
        aria-expanded={aberto}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-text-sec transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent"
      >
        <User size={15} />
      </button>

      {aberto && (
        <div className="absolute right-0 top-10 z-[300] w-[min(15rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-card p-1.5 shadow-lg">
          <div className="border-b border-border-sub px-3 py-2">
            <p className="truncate text-sm font-medium text-text">{usuario.nome}</p>
            <p className="text-xs text-text-sec">{usuario.login} · {ROTULO_PERFIL[usuario.perfil]}</p>
          </div>
          <button type="button" className={item} onClick={() => { setAberto(false); setSenhaAberta(true); }}>
            <KeyRound size={14} /> Alterar senha
          </button>
          <button type="button" className={item} onClick={() => sair.mutate()}>
            <LogOut size={14} /> Sair
          </button>
        </div>
      )}

      <AnimatedModal aberto={senhaAberta} onFechar={() => setSenhaAberta(false)} maxWidth="max-w-sm">
        <div className="relative overflow-y-auto p-5">
          <button
            type="button"
            onClick={() => setSenhaAberta(false)}
            aria-label="Fechar"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-text-sec hover:bg-hover hover:text-text"
          >
            <X size={18} />
          </button>
          <h2 className="mb-3 pr-10 text-base font-semibold text-text">Alterar senha</h2>
          <FormTrocarSenha onConcluir={() => setSenhaAberta(false)} />
        </div>
      </AnimatedModal>
    </div>
  );
}
