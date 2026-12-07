import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import type { Perfil } from '@/features/auth/hooks/useAuth';

export type Usuario = {
  id: number;
  login: string;
  nome: string;
  perfil: Perfil;
  ativo: boolean;
  trocar_senha: boolean;
  criado_em: string;
  ultimo_login_em: string | null;
  provisoria_expira_em: string | null;
  sessoes_ativas: number;
};

const CHAVE = ['usuarios'] as const;

export function useUsuarios() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async () => (await apiFetch<{ itens: Usuario[] }>('/usuarios')).itens,
  });
}

export function useCriarUsuario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { login: string; nome: string; perfil: Perfil }) =>
      apiFetch<Usuario & { senha_provisoria: string }>('/usuarios', { method: 'POST', body: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useAtualizarUsuario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...v }: { id: number; nome: string; perfil: Perfil; ativo: boolean }) =>
      apiFetch<Usuario>(`/usuarios/${id}`, { method: 'PATCH', body: v }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useRedefinirSenha() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      apiFetch<{ senha_provisoria: string }>(`/usuarios/${id}/senha`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

export function useEncerrarSessoes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiFetch<{ ok: boolean }>(`/usuarios/${id}/encerrar-sessoes`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}
