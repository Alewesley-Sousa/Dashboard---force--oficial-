import { useState, type FormEvent } from 'react';
import { CartaoAcesso, CLASSE_BOTAO, CLASSE_CAMPO } from '../components/CartaoAcesso';
import { useLogin } from '../hooks/useAuth';

export function LoginPage() {
  const [login, setLogin] = useState('');
  const [senha, setSenha] = useState('');
  const entrar = useLogin();

  function enviar(e: FormEvent) {
    e.preventDefault();
    entrar.mutate({ login: login.trim(), senha });
  }

  return (
    <CartaoAcesso titulo="Force Dashboard" subtitulo="Entre com seu usuário e senha.">
      <form onSubmit={enviar} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-xs text-text-sec">
          Usuário
          <input className={CLASSE_CAMPO} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label className="flex flex-col gap-1 text-xs text-text-sec">
          Senha
          <input className={CLASSE_CAMPO} type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
        </label>
        {entrar.isError && (
          <p role="alert" className="text-xs text-red-500">{entrar.error.message}</p>
        )}
        <button type="submit" className={CLASSE_BOTAO} disabled={entrar.isPending || !login || !senha}>
          {entrar.isPending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </CartaoAcesso>
  );
}
