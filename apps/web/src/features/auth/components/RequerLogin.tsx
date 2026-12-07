import type { ReactNode } from 'react';
import { LoginPage } from '../pages/LoginPage';
import { TrocarSenhaPage } from '../pages/TrocarSenhaPage';
import { UsuarioContext, useSessao } from '../hooks/useAuth';

/** Porta de entrada do app: só mostra o conteúdo com sessão válida e senha em dia. */
export function RequerLogin({ children }: { children: ReactNode }) {
  const { data: usuario, isPending, isError, refetch } = useSessao();

  if (isPending) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-text-sec">Carregando…</div>;
  }
  if (isError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-sm text-text-sec">
        Não foi possível falar com a API.
        <button type="button" onClick={() => refetch()} className="rounded-lg border border-border px-3 py-1.5 hover:bg-hover">
          Tentar de novo
        </button>
      </div>
    );
  }
  if (!usuario) return <LoginPage />;
  if (usuario.trocar_senha) return <TrocarSenhaPage />;

  return <UsuarioContext.Provider value={usuario}>{children}</UsuarioContext.Provider>;
}
