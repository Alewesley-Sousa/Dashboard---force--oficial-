import { and, count, eq, ne } from 'drizzle-orm';
import { db } from '@force/db/client';
import { PERFIS, usuarios, type Perfil } from '@force/db/schema';
import { agoraSql } from '../../shared/agora-sql.js';
import { badRequest, conflito, notFound } from '../../shared/errors.js';
import { encerrarSessoesDoUsuario, normalizarLogin } from '../auth/auth.service.js';
import { erroDeSenha, gerarSenhaProvisoria, hashSenha } from '../auth/senha.js';

export const LOGIN_RE = /^[a-z0-9._-]{3,32}$/;

const colunasPublicas = {
  id: usuarios.id,
  login: usuarios.login,
  nome: usuarios.nome,
  perfil: usuarios.perfil,
  ativo: usuarios.ativo,
  trocar_senha: usuarios.trocar_senha,
  criado_em: usuarios.criado_em,
  ultimo_login_em: usuarios.ultimo_login_em,
};

export function listarUsuarios() {
  return db.select(colunasPublicas).from(usuarios).orderBy(usuarios.nome).all();
}

export function contarUsuariosAtivos(): number {
  return db.select({ n: count() }).from(usuarios).where(eq(usuarios.ativo, true)).get()?.n ?? 0;
}

function exigirSenhaValida(senha: string) {
  const erro = erroDeSenha(senha);
  if (erro) throw badRequest(erro);
}

export async function criarUsuario(dados: { login: string; nome: string; perfil: Perfil; senha?: string; trocarSenha?: boolean }) {
  const login = normalizarLogin(dados.login);
  if (!LOGIN_RE.test(login)) throw badRequest('Login: use de 3 a 32 letras minúsculas, números, ponto, hífen ou sublinhado');
  if (!dados.nome.trim()) throw badRequest('Informe o nome');
  const gerada = dados.senha === undefined;
  const senha = dados.senha ?? gerarSenhaProvisoria();
  exigirSenhaValida(senha);
  if (db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.login, login)).get()) {
    throw conflito(`Já existe um usuário com o login "${login}"`);
  }
  const criado = db
    .insert(usuarios)
    .values({
      login,
      nome: dados.nome.trim(),
      perfil: dados.perfil,
      senha_hash: await hashSenha(senha),
      trocar_senha: dados.trocarSenha ?? true,
    })
    .returning(colunasPublicas)
    .get();
  // A senha gerada só existe aqui: é mostrada uma vez ao administrador e nunca fica guardada em claro.
  return gerada ? { ...criado, senha_provisoria: senha } : criado;
}

function outrosAdminsAtivos(idIgnorado: number): number {
  return (
    db
      .select({ n: count() })
      .from(usuarios)
      .where(and(eq(usuarios.perfil, 'admin'), eq(usuarios.ativo, true), ne(usuarios.id, idIgnorado)))
      .get()?.n ?? 0
  );
}

export function atualizarUsuario(
  id: number,
  quemEstaFazendo: number,
  mudancas: { nome?: string; perfil?: Perfil; ativo?: boolean },
) {
  const atual = db.select().from(usuarios).where(eq(usuarios.id, id)).get();
  if (!atual) throw notFound('Usuário não encontrado');

  const perfil = mudancas.perfil ?? atual.perfil;
  const ativo = mudancas.ativo ?? atual.ativo;
  if (mudancas.perfil && !PERFIS.includes(mudancas.perfil)) throw badRequest('Perfil inválido');

  const deixaDeSerAdminAtivo = atual.perfil === 'admin' && atual.ativo && (perfil !== 'admin' || !ativo);
  if (deixaDeSerAdminAtivo && outrosAdminsAtivos(id) === 0) {
    throw conflito('Precisa existir pelo menos um administrador ativo');
  }
  if (id === quemEstaFazendo && (!ativo || perfil !== atual.perfil)) {
    throw conflito('Você não pode desativar nem mudar o perfil da própria conta');
  }
  if (mudancas.nome !== undefined && !mudancas.nome.trim()) throw badRequest('Informe o nome');

  const novo = db
    .update(usuarios)
    .set({ nome: mudancas.nome?.trim() ?? atual.nome, perfil, ativo, atualizado_em: agoraSql() })
    .where(eq(usuarios.id, id))
    .returning(colunasPublicas)
    .get();
  if (!ativo || perfil !== atual.perfil) encerrarSessoesDoUsuario(id);
  return novo;
}

/** Gera uma nova senha provisória (esqueceu a senha); o usuário troca no próximo acesso. Devolve a senha para o admin repassar. */
export async function redefinirSenha(id: number, senhaEscolhida?: string): Promise<string> {
  const senha = senhaEscolhida ?? gerarSenhaProvisoria();
  exigirSenhaValida(senha);
  const atual = db.select({ id: usuarios.id }).from(usuarios).where(eq(usuarios.id, id)).get();
  if (!atual) throw notFound('Usuário não encontrado');
  db.update(usuarios)
    .set({ senha_hash: await hashSenha(senha), trocar_senha: true, atualizado_em: agoraSql() })
    .where(eq(usuarios.id, id))
    .run();
  encerrarSessoesDoUsuario(id);
  return senha;
}
