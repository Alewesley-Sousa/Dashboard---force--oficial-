import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

export type BackupInfo = {
  nome: string;
  origem: 'auto' | 'manual';
  tamanho: number;
  criado_em: string;
};

export type BackupStatus = {
  banco: { arquivo: string; tamanho: number };
  config: { intervalo_horas: number; manter: number; pasta: string };
  backups: BackupInfo[];
};

const CHAVE = ['backups'] as const;

export function useBackups() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => apiFetch<BackupStatus>('/backup'),
    staleTime: 30_000,
  });
}

export function useCriarBackup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<BackupInfo>('/backup', { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** URL de download direto (o navegador baixa o arquivo). */
export function urlDownloadBackup(nome: string): string {
  const base = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
  return `${base}/backup/${encodeURIComponent(nome)}/download`;
}

export function formatarTamanho(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
