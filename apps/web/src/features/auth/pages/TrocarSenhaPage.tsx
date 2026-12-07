import { CartaoAcesso } from '../components/CartaoAcesso';
import { FormTrocarSenha } from '../components/FormTrocarSenha';
import { useLogout } from '../hooks/useAuth';

/** Tela obrigatória: a senha foi definida por um administrador e precisa ser trocada. */
export function TrocarSenhaPage() {
  const sair = useLogout();
  return (
    <CartaoAcesso titulo="Defina sua senha" subtitulo="Sua senha foi definida por um administrador. Crie uma nova para continuar.">
      <FormTrocarSenha />
      <button type="button" onClick={() => sair.mutate()} className="mt-3 w-full text-center text-xs text-text-sec hover:text-text">
        Sair
      </button>
    </CartaoAcesso>
  );
}
