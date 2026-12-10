import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CLASSE_BOTAO, CLASSE_CAMPO } from '@/features/auth/components/CartaoAcesso';
import { ROTULO_PERFIL, type Perfil } from '@/features/auth/hooks/useAuth';
import { SenhaProvisoria } from './SenhaProvisoria';
import { useAtualizarUsuario, useCriarUsuario, useEncerrarSessoes, useRedefinirSenha, type Usuario } from '../hooks/useUsuarios';

const PERFIS: Perfil[] = ['admin', 'editor', 'leitor'];

type Props = {
  usuario: Usuario | null;
  onConcluir: () => void;
  /** Avisa quando a senha provisória está na tela (o modal não deve fechar sem a pessoa anotar). */
  onSenhaVisivel?: (visivel: boolean) => void;
};

/** Cria (usuario = null) ou edita um usuário. A senha informada é provisória: a pessoa troca no primeiro acesso. */
export function FormUsuario({ usuario, onConcluir, onSenhaVisivel }: Props) {
  const editando = usuario !== null;
  const [login, setLogin] = useState(usuario?.login ?? '');
  const [nome, setNome] = useState(usuario?.nome ?? '');
  const [perfil, setPerfil] = useState<Perfil>(usuario?.perfil ?? 'leitor');
  const [ativo, setAtivo] = useState(usuario?.ativo ?? true);
  const [gerada, setGerada] = useState<{ login: string; senha: string } | null>(null);

  const criar = useCriarUsuario();
  const atualizar = useAtualizarUsuario();
  const redefinir = useRedefinirSenha();
  const encerrar = useEncerrarSessoes();
  const erro = criar.error ?? atualizar.error ?? redefinir.error;
  const ocupado = criar.isPending || atualizar.isPending || redefinir.isPending;

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!editando) {
      criar.mutate(
        { login: login.trim().toLowerCase(), nome: nome.trim(), perfil },
        { onSuccess: (r) => { toast.success('Usuário criado'); setGerada({ login: r.login, senha: r.senha_provisoria }); onSenhaVisivel?.(true); } },
      );
      return;
    }
    atualizar.mutate(
      { id: usuario.id, nome: nome.trim(), perfil, ativo },
      { onSuccess: () => { toast.success('Usuário atualizado'); onConcluir(); } },
    );
  }

  function gerarNova() {
    if (!usuario) return;
    redefinir.mutate(usuario.id, {
      onSuccess: (r) => {
        setGerada({ login: usuario.login, senha: r.senha_provisoria });
        onSenhaVisivel?.(true);
      },
    });
  }

  if (gerada) return <SenhaProvisoria login={gerada.login} senha={gerada.senha} onFechar={() => { onSenhaVisivel?.(false); onConcluir(); }} />;

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <h2 className="pr-10 text-base font-semibold text-text">{editando ? `Editar ${usuario.login}` : 'Novo usuário'}</h2>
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
      {!editando && (
        <p className="text-xs text-text-sec">
          O sistema gera uma senha provisória e mostra para você na próxima etapa. A pessoa cria a senha dela no primeiro acesso.
        </p>
      )}
      {erro && <p role="alert" className="text-xs text-red-500">{erro.message}</p>}
      <button type="submit" className={CLASSE_BOTAO} disabled={ocupado}>{ocupado ? 'Salvando…' : editando ? 'Salvar' : 'Criar usuário'}</button>
      {editando && (
        <button
          type="button"
          onClick={gerarNova}
          disabled={ocupado}
          className="w-full rounded-lg border border-border px-3 py-2.5 text-sm text-text hover:bg-hover disabled:opacity-50"
        >
          Esqueceu a senha? Gerar nova senha provisória
        </button>
      )}
      {editando && (
        <button
          type="button"
          onClick={() =>
            encerrar.mutate(usuario.id, { onSuccess: () => toast.success(`Sessões de ${usuario.login} encerradas`) })
          }
          disabled={ocupado || encerrar.isPending || usuario.sessoes_ativas === 0}
          className="w-full rounded-lg border border-border px-3 py-2.5 text-sm text-text hover:bg-hover disabled:opacity-50"
        >
          Encerrar sessões abertas ({usuario.sessoes_ativas})
        </button>
      )}
    </form>
  );
}
