import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CLASSE_BOTAO, CLASSE_CAMPO } from '@/features/auth/components/CartaoAcesso';
import { ROTULO_PERFIL, type Perfil } from '@/features/auth/hooks/useAuth';
import { useAtualizarUsuario, useCriarUsuario, useRedefinirSenha, type Usuario } from '../hooks/useUsuarios';

const PERFIS: Perfil[] = ['admin', 'editor', 'leitor'];

type Props = { usuario: Usuario | null; onConcluir: () => void };

/** Cria (usuario = null) ou edita um usuário. A senha informada é provisória: a pessoa troca no primeiro acesso. */
export function FormUsuario({ usuario, onConcluir }: Props) {
  const editando = usuario !== null;
  const [login, setLogin] = useState(usuario?.login ?? '');
  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [perfil, setPerfil] = useState<Perfil>(usuario?.perfil ?? 'leitor');
  const [ativo, setAtivo] = useState(usuario?.ativo ?? true);
  const [senha, setSenha] = useState('');

  const criar = useCriarUsuario();
  const atualizar = useAtualizarUsuario();
  const redefinir = useRedefinirSenha();
  const erro = criar.error ?? atualizar.error ?? redefinir.error;
  const ocupado = criar.isPending || atualizar.isPending || redefinir.isPending;

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!editando) {
      criar.mutate(
        { login: login.trim().toLowerCase(), nome: nome.trim(), perfil, senha },
        { onSuccess: () => { toast.success('Usuário criado'); onConcluir(); } },
      );
      return;
    }
    atualizar.mutate(
      { id: usuario.id, nome: nome.trim(), perfil, ativo },
      {
        onSuccess: () => {
          if (!senha) { toast.success('Usuário atualizado'); onConcluir(); return; }
          redefinir.mutate(
            { id: usuario.id, senha },
            { onSuccess: () => { toast.success('Usuário atualizado e senha redefinida'); onConcluir(); } },
          );
        },
      },
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <h2 className="text-base font-semibold text-text">{editando ? `Editar ${usuario.login}` : 'Novo usuário'}</h2>
      {!editando && (
        <label className="flex flex-col gap-1 text-xs text-text-sec">
          Usuário (letras minúsculas, números, ponto, hífen ou _; 3 a 32)
          <input className={CLASSE_CAMPO} value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="off" required />
        </label>
      )}
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        Nome
        <input className={CLASSE_CAMPO} value={nome} onChange={(e) => setNome(e.target.value)} required />
      </label>
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        Perfil
        <select className={CLASSE_CAMPO} value={perfil} onChange={(e) => setPerfil(e.target.value as Perfil)}>
          {PERFIS.map((p) => <option key={p} value={p}>{ROTULO_PERFIL[p]}</option>)}
        </select>
      </label>
      {editando && (
        <label className="flex items-center gap-2 text-sm text-text">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} /> Ativo
        </label>
      )}
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        {editando ? 'Nova senha provisória (deixe vazio para manter)' : 'Senha provisória (mínimo 8 caracteres)'}
        <input className={CLASSE_CAMPO} type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" required={!editando} />
      </label>
      {erro && <p role="alert" className="text-xs text-red-500">{erro.message}</p>}
      <button type="submit" className={CLASSE_BOTAO} disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar'}</button>
    </form>
  );
}
