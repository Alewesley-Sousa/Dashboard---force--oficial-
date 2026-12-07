import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { ROTULO_PERFIL } from '@/features/auth/hooks/useAuth';
import { FormUsuario } from '../components/FormUsuario';
import { useUsuarios, type Usuario } from '../hooks/useUsuarios';

function situacao(u: Usuario): string {
  if (!u.ativo) return 'Inativo';
  if (u.trocar_senha) {
    const venceu = u.provisoria_expira_em && new Date(u.provisoria_expira_em.replace(' ', 'T') + 'Z').getTime() < Date.now();
    return venceu ? 'Senha provisória vencida' : 'Aguardando 1º acesso';
  }
  return u.sessoes_ativas > 0 ? `Ativo · ${u.sessoes_ativas} sessão(ões)` : 'Ativo';
}

function data(v: string | null) {
  return v ? new Date(v.replace(' ', 'T') + 'Z').toLocaleString('pt-BR') : '—';
}

export function UsuariosPage() {
  const { data: itens, isPending, isError, error } = useUsuarios();
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);

  function abrir(u: Usuario | null) {
    setEditando(u);
    setAberto(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">Usuários</h1>
          <p className="text-sm text-text-sec">Quem pode entrar no sistema e com qual perfil.</p>
        </div>
        <button type="button" onClick={() => abrir(null)} className="flex min-h-10 items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-white hover:opacity-90">
          <Plus size={15} /> Novo usuário
        </button>
      </div>

      {isPending && <p className="text-sm text-text-sec">Carregando…</p>}
      {isError && <p className="text-sm text-red-500">{error.message}</p>}

      {itens && (
        <>
        <ul className="flex flex-col gap-2 md:hidden">
          {itens.map((u) => (
            <li key={u.id} className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-text">{u.nome}</p>
                <p className="font-mono text-xs text-text-sec">{u.login}</p>
                <p className="mt-1 text-xs text-text-sec">
                  {ROTULO_PERFIL[u.perfil]} · {situacao(u)}
                </p>
                <p className="text-xs text-text-ter">Último acesso: {data(u.ultimo_login_em)}</p>
              </div>
              <button type="button" onClick={() => abrir(u)} aria-label={`Editar ${u.login}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-text-sec hover:bg-hover">
                <Pencil size={16} />
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-left text-xs text-text-sec">
              <tr>
                <th className="px-3 py-2">Usuário</th>
                <th className="px-3 py-2">Nome</th>
                <th className="px-3 py-2">Perfil</th>
                <th className="px-3 py-2">Situação</th>
                <th className="px-3 py-2">Último acesso</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {itens.map((u) => (
                <tr key={u.id} className="border-b border-border-sub last:border-0">
                  <td className="px-3 py-2 font-mono text-xs">{u.login}</td>
                  <td className="px-3 py-2">{u.nome}</td>
                  <td className="px-3 py-2">{ROTULO_PERFIL[u.perfil]}</td>
                  <td className="px-3 py-2">
                    {situacao(u)}
                  </td>
                  <td className="px-3 py-2 text-text-sec">{data(u.ultimo_login_em)}</td>
                  <td className="px-3 py-2 text-right">
                    <button type="button" onClick={() => abrir(u)} aria-label={`Editar ${u.login}`} className="rounded p-1.5 text-text-sec hover:bg-hover hover:text-text">
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <AnimatedModal aberto={aberto} onFechar={() => setAberto(false)} fecharNoBackdrop={false} maxWidth="max-w-md">
        <div className="p-5">
          <FormUsuario key={editando?.id ?? 'novo'} usuario={editando} onConcluir={() => setAberto(false)} />
        </div>
      </AnimatedModal>
    </div>
  );
}
