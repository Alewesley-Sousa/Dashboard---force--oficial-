import type { Perfil } from '@force/db/schema';

/** Usuário da sessão atual, disponível em `c.get('usuario')` nas rotas autenticadas. */
export type UsuarioSessao = {
  id: number;
  login: string;
  nome: string;
  perfil: Perfil;
  trocar_senha: boolean;
};

declare module 'hono' {
  interface ContextVariableMap {
    usuario: UsuarioSessao;
  }
}
