import type { Perfil } from '@force/db/schema';

/**
 * Quem pode chamar o quê. Função pura (sem banco, sem Hono) para ser fácil de testar e de ler.
 *
 *  - publica:  qualquer um (login e saúde do serviço)
 *  - qualquer: usuário logado, de qualquer perfil
 *  - editor:   altera dados (ativos, pneus, eventos, importações, sincronização…)
 *  - admin:    usuários, auditoria, backup e configurações
 */
export type Exigencia = 'publica' | 'qualquer' | 'editor' | 'admin';

const ESCRITA = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const RANK: Record<Perfil, number> = { leitor: 0, editor: 1, admin: 2 };
const NECESSARIO: Record<Exclude<Exigencia, 'publica'>, number> = { qualquer: 0, editor: 1, admin: 2 };

export function exigenciaDaRota(metodo: string, caminho: string): Exigencia {
  const m = metodo.toUpperCase();
  const primeiro = '/' + (caminho.split('/')[1] ?? '');

  if (caminho === '/health' || caminho === '/auth/login') return 'publica';
  if (primeiro === '/auth') return 'qualquer';

  if (primeiro === '/usuarios' || primeiro === '/auditoria' || primeiro === '/backup') return 'admin';
  if (primeiro === '/configuracoes') return ESCRITA.has(m) ? 'admin' : 'qualquer';

  // "Testar alerta" é um POST que só calcula, não grava nada.
  if (m === 'POST' && caminho === '/alertas/testar') return 'qualquer';

  return ESCRITA.has(m) ? 'editor' : 'qualquer';
}

export function perfilPermite(perfil: Perfil, exigencia: Exclude<Exigencia, 'publica'>): boolean {
  return RANK[perfil] >= NECESSARIO[exigencia];
}
