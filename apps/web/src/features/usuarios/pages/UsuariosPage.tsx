import { useState } from 'react';
import { Pencil, Plus, Power, X } from 'lucide-react';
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

function data(v: string | null) {
  return v ? new Date(v.replace(' ', 'T') + 'Z').toLocaleString('pt-BR') : '—';
}

type Acoes = {
  meuId: number;
  ocupado: boolean;
  onAlternar: (u: Usuario) => void;
  onEditar: (u: Usuario) => void;
};

function BotaoAtivo({ u, acoes, grande }: { u: Usuario; acoes: Acoes; grande?: boolean }) {
  const propria = acoes.meuId === u.id;
  return (
    <button
      type="button"
      onClick={() => acoes.onAlternar(u)}
      disabled={propria || acoes.ocupado}
      title={propria ? 'Você não pode desativar a própria conta' : u.ativo ? 'Desativar' : 'Reativar'}
      aria-label={`${u.ativo ? 'Desativar' : 'Reativar'} ${u.login}`}
      className={`flex items-center justify-center rounded-lg hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40 ${grande ? 'h-11 w-11' : 'p-1.5'} ${u.ativo ? 'text-red-500' : 'text-green-500'}`}
    >
      <Power size={grande ? 16 : 14} />
    </button>
  );
}

function ListaMobile({ itens, acoes }: { itens: Usuario[]; acoes: Acoes }) {
  return (
    <ul className="flex flex-col gap-2 md:hidden">
      {itens.map((u) => (
        <li key={u.id} className={`flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-3 ${u.ativo ? '' : 'opacity-70'}`}>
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
            <BotaoAtivo u={u} acoes={acoes} grande />
            <button type="button" onClick={() => acoes.onEditar(u)} aria-label={`Editar ${u.login}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-text-sec hover:bg-hover">
              <Pencil size={16} />
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function TabelaDesktop({ itens, acoes }: { itens: Usuario[]; acoes: Acoes }) {
  return (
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
            <tr key={u.id} className={`border-b border-border-sub last:border-0 ${u.ativo ? '' : 'opacity-70'}`}>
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
                  <BotaoAtivo u={u} acoes={acoes} />
                  <button type="button" onClick={() => acoes.onEditar(u)} aria-label={`Editar ${u.login}`} className="rounded p-1.5 text-text-sec hover:bg-hover hover:text-text">
                    <Pencil size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Grupo({ titulo, itens, acoes }: { titulo: string; itens: Usuario[]; acoes: Acoes }) {
  if (itens.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-semibold text-text-sec">
        {titulo} <span className="font-normal text-text-ter">({itens.length})</span>
      </h2>
      <ListaMobile itens={itens} acoes={acoes} />
      <TabelaDesktop itens={itens} acoes={acoes} />
    </section>
  );
}

export function UsuariosPage() {
  const { data: itens, isPending, isError, error } = useUsuarios();
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Usuario | null>(null);
  // Com a senha provisória na tela, o modal só fecha pelo botão "Já anotei": ela não aparece de novo.
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const eu = useUsuario();
  const atualizar = useAtualizarUsuario();
  const [erroAtivo, setErroAtivo] = useState<string | null>(null);

  function abrir(u: Usuario | null) {
    setEditando(u);
    setSenhaVisivel(false);
    setAberto(true);
  }

  function alternar(u: Usuario) {
    if (u.ativo && !window.confirm(`Desativar ${u.nome} (${u.login})? A pessoa perde o acesso e as sessões abertas caem.`)) return;
    setErroAtivo(null);
    atualizar.mutate(
      { id: u.id, nome: u.nome, perfil: u.perfil, ativo: !u.ativo },
      { onError: (e) => setErroAtivo(e.message) },
    );
  }

  const acoes: Acoes = { meuId: eu.id, ocupado: atualizar.isPending, onAlternar: alternar, onEditar: abrir };
  const ativos = itens?.filter((u) => u.ativo) ?? [];
  const inativos = itens?.filter((u) => !u.ativo) ?? [];

  return (
    <div className="flex flex-col gap-5">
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
          <Grupo titulo="Ativos" itens={ativos} acoes={acoes} />
          <Grupo titulo="Inativos" itens={inativos} acoes={acoes} />
        </>
      )}

      <AnimatedModal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        bloqueado={senhaVisivel}
        maxWidth="max-w-md"
      >
        <div className="relative overflow-y-auto p-5">
          {!senhaVisivel && (
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Fechar"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg text-text-sec hover:bg-hover hover:text-text"
            >
              <X size={18} />
            </button>
          )}
          <FormUsuario
            key={editando?.id ?? 'novo'}
            usuario={editando}
            onConcluir={() => setAberto(false)}
            onSenhaVisivel={setSenhaVisivel}
          />
        </div>
      </AnimatedModal>
    </div>
  );
}
