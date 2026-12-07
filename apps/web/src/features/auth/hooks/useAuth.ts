import { createContext, useContext } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api/client';

export type Perfil = 'admin' | 'editor' | 'leitor';

export type UsuarioSessao = {
  id: number;
  login: string;
  nome: string;
  perfil: Perfil;
  trocar_senha: boolean;
};

export const ROTULO_PERFIL: Record<Perfil, string> = {
  admin: 'Administrador',
  editor: 'Editor',
  leitor: 'Leitor',
};

const CHAVE = ['auth', 'eu'] as const;

/** Limpa os dados em cache de outro usuário, mantendo a consulta de sessão (que a tela observa). */
function limparDados(qc: QueryClient) {
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
}

/** Tamanho mínimo de senha definido pelo administrador. */
export function useMinimoSenha() {
  return useQuery({
    queryKey: ['auth', 'politica-senha'],
    queryFn: async () => (await apiFetch<{ minimo: number }>('/auth/politica-senha')).minimo,
    staleTime: 5 * 60_000,
  });
}

/** Quem está logado (null = ninguém). Um 401 não é erro: só significa "faça login". */
export function useSessao() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async () => {
      try {
        const r = await apiFetch<{ usuario: UsuarioSessao }>('/auth/eu');
        return r.usuario;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: Infinity,
    retry: false,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { login: string; senha: string }) =>
      apiFetch<{ usuario: UsuarioSessao }>('/auth/login', { method: 'POST', body: v }),
    onSuccess: (r) => {
      limparDados(qc);
      qc.setQueryData(CHAVE, r.usuario);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
    onSettled: () => {
      limparDados(qc);
      qc.setQueryData(CHAVE, null);
    },
  });
}

export function useTrocarSenha() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { senha_atual: string; senha_nova: string }) =>
      apiFetch<{ ok: boolean }>('/auth/senha', { method: 'POST', body: v }),
    onSuccess: () => {
      qc.setQueryData<UsuarioSessao | null>(CHAVE, (u) => (u ? { ...u, trocar_senha: false } : u));
    },
  });
}

/* ---------- Contexto (usuário já autenticado dentro do app) ---------- */

export const UsuarioContext = createContext<UsuarioSessao | null>(null);

export function useUsuario(): UsuarioSessao {
  const u = useContext(UsuarioContext);
  if (!u) throw new Error('useUsuario fora do RequerLogin');
  return u;
}

export function useEhAdmin(): boolean {
  return useUsuario().perfil === 'admin';
}

export function podeEditar(u: UsuarioSessao): boolean {
  return u.perfil !== 'leitor';
}
