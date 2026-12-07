import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { CLASSE_BOTAO, CLASSE_CAMPO } from './CartaoAcesso';
import { useMinimoSenha, useTrocarSenha } from '../hooks/useAuth';
import { senhaValida } from '../lib/senha';
import { RequisitosSenha } from './RequisitosSenha';

/** Formulário de troca da própria senha (usado na tela obrigatória e no modal do menu). */
export function FormTrocarSenha({ onConcluir }: { onConcluir?: () => void }) {
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [repetir, setRepetir] = useState('');
  const trocar = useTrocarSenha();
  const minimo = useMinimoSenha().data ?? 10;
  const diferente = repetir !== '' && nova !== repetir;

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (nova !== repetir) return;
    trocar.mutate(
      { senha_atual: atual, senha_nova: nova },
      {
        onSuccess: () => {
          toast.success('Senha alterada');
          onConcluir?.();
        },
      },
    );
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        Senha atual (ou a provisória que você recebeu)
        <input className={CLASSE_CAMPO} type="password" value={atual} onChange={(e) => setAtual(e.target.value)} autoComplete="current-password" required />
      </label>
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        Nova senha
        <input className={CLASSE_CAMPO} type="password" value={nova} onChange={(e) => setNova(e.target.value)} autoComplete="new-password" required />
      </label>
      <RequisitosSenha senha={nova} minimo={minimo} />
      <label className="flex flex-col gap-1 text-xs text-text-sec">
        Repita a nova senha
        <input className={CLASSE_CAMPO} type="password" value={repetir} onChange={(e) => setRepetir(e.target.value)} autoComplete="new-password" required />
      </label>
      {diferente && <p className="text-xs text-red-500">As senhas não são iguais.</p>}
      {trocar.isError && <p role="alert" className="text-xs text-red-500">{trocar.error.message}</p>}
      <button type="submit" className={CLASSE_BOTAO} disabled={trocar.isPending || !atual || !senhaValida(nova, minimo) || nova !== repetir}>
        {trocar.isPending ? 'Salvando…' : 'Alterar senha'}
      </button>
    </form>
  );
}
