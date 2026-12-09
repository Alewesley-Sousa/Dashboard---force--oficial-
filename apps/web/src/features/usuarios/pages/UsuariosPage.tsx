import { useState } from 'react';
import { Pencil, Plus, Power } from 'lucide-react';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { ROTULO_PERFIL, useUsuario } from '@/features/auth/hooks/useAuth';
import { FormUsuario } from '../components/FormUsuario';
import { useAtualizarUsuario, useUsuarios, type Usuario } from '../hooks/useUsuarios';

function situacao(u: Usuario): string {
  if (!u.ativo) return 'Inativo';
  if (u.trocar_senha) {
    const venceu = u.provisoria_expira_em && new Date(u.provisoria_expira_em.replace(' ', 'T') + 'Z').getTime() < Date.now();
    return venceu ? 'Senha provisória vencida' : 'Aguardando 1º acesso';
  }
  return u.sessoes_ativas > 0 ? `Ativo · ${u.sessoes_ativas} sessão(ões)` : 'Ativo';
}

function Bolinha({ ativo }: { ativo: boolean }) {
  return (
    <span
      role="img"
      aria-label={ativo ? 'Ativo' : 'Inativo'}
      title={ativo ? 'Ativo' : 'Inativo'}
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${ativo ? 'bg-green-500' : 'bg-red-500'}`}
    />
  );
}

function BotaoAtivo({
  u,
  propria,
  ocupado,
  onAlternar,
  grande,
}: {
  u: Usuario;
  propria: boolean;
  ocupado: boolean;
  onAlternar: (u: Usuario) => void;
  grande?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => onAlternar(u)}
      disabled={propria || ocupado}
      title={propria ? 'Você não pode desativar a própria conta' : u.ativo ? 'Desativar' : 'Reativar'}
      aria-label={`${u.ativo ? 'Desativar' : 'Reativar'} ${u.login}`}
      className={`flex items-center justify-center rounded-lg hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40 ${grande ? 'h-11 w-11' : 'p-1.5'} ${u.ativo ? 'text-red-500' : 'text-green-500'}`}
    >
      <Power size={grande ? 16 : 14} />
    </button>
  );
}

function data(v: string | null) {
  return v ? new Date(v.replace(' ', 'T') + 'Z').toLocaleString('pt-BR') : '—';
}

export function UsuariosPage() {
  const { data: itens, isPending, isError, error } = useUsuarios();
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const eu = useUsuario();
  const atualizar = useAtualizarUsuario();
  const [erroAtivo, setErroAtivo] = useState<string | null>(null);

  function alternar(u: Usuario) {
    if (u.ativo && !window.confirm(`Desativar ${u.nome} (${u.login})? A pessoa perde o acesso e as sessões abertas caem.`)) return;
    setErroAtivo(null);
    atualizar.mutate(
      { id: u.id, nome: u.nome, perfil: u.perfil, ativo: !u.ativo },
      { onError: (e) => setErroAtivo(e.message) },
    );
  }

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

      {erroAtivo && <p role="alert" className="text-sm text-red-500">{erroAtivo}</p>}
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
                <p className="mt-1 flex items-center gap-1.5 text-xs text-text-sec">
                  <Bolinha ativo={u.ativo} />
                  {ROTULO_PERFIL[u.perfil]} · {situacao(u)}
                </p>
                <p className="text-xs text-text-ter">Último acesso: {data(u.ultimo_login_em)}</p>
              </div>
              <div className="flex shrink-0">
                <BotaoAtivo u={u} propria={eu.id === u.id} ocupado={atualizar.isPending} onAlternar={alternar} grande />
                <button type="button" onClick={() => abrir(u)} aria-label={`Editar ${u.login}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-text-sec hover:bg-hover">
                  <Pencil size={16} />
                </button>
              </div>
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
                    <span className="flex items-center gap-2">
                      <Bolinha ativo={u.ativo} />
                      {situacao(u)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-text-sec">{data(u.ultimo_login_em)}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                    <BotaoAtivo u={u} propria={eu.id === u.id} ocupado={atualizar.isPending} onAlternar={alternar} />
                    <button type="button" onClick={() => abrir(u)} aria-label={`Editar ${u.login}`} className="rounded p-1.5 text-text-sec hover:bg-hover hover:text-text">
                      <Pencil size={14} />
                    </button>
                    </div>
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
