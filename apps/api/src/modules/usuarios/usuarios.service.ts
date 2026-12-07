import { and, count, eq, ne, sql } from 'drizzle-orm';
import { db } from '@force/db/client';
import { PERFIS, usuarios, type Perfil } from '@force/db/schema';
import { agoraSql } from '../../shared/agora-sql.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';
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
  provisoria_expira_em: usuarios.provisoria_expira_em,
};

export function listarUsuarios() {
  return db
    .select({
      ...colunasPublicas,
      sessoes_ativas: sql<number>`(select count(*) from sessoes s where s.usuario_id = ${usuarios.id} and s.expira_em > datetime('now'))`,
    })
    .from(usuarios)
    .orderBy(usuarios.nome)
    .all();
}

export function contarUsuariosAtivos(): number {
  return db.select({ n: count() }).from(usuarios).where(eq(usuarios.ativo, true)).get()?.n ?? 0;
}

/** Regra vigente para senhas escolhidas pelas pessoas (o tamanho mínimo vem de Configurações). */
export function opcoesDeSenha(quem?: { login?: string; nome?: string }) {
  return { minimo: obterConfig().senha_tamanho_minimo, ...quem };
}

function exigirSenhaValida(senha: string, quem?: { login?: string; nome?: string }) {
  const erro = erroDeSenha(senha, opcoesDeSenha(quem));
  if (erro) throw badRequest(erro);
}

const formatoSql = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

/** Quando a senha provisória que está sendo gerada agora deixa de valer. */
function expiracaoProvisoria(): string {
  return formatoSql(new Date(Date.now() + obterConfig().senha_provisoria_horas * 3_600_000));
}

export async function criarUsuario(dados: { login: string; nome: string; perfil: Perfil; senha?: string; trocarSenha?: boolean }) {
  const login = normalizarLogin(dados.login);
  if (!LOGIN_RE.test(login)) throw badRequest('Login: use de 3 a 32 letras minúsculas, números, ponto, hífen ou sublinhado');
  if (!dados.nome.trim()) throw badRequest('Informe o nome');
  const gerada = dados.senha === undefined;
  const senha = dados.senha ?? gerarSenhaProvisoria(obterConfig().senha_tamanho_minimo);
  if (!gerada) exigirSenhaValida(senha, { login, nome: dados.nome });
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
      provisoria_expira_em: (dados.trocarSenha ?? true) ? expiracaoProvisoria() : null,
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
  const atual = db.select({ id: usuarios.id, login: usuarios.login, nome: usuarios.nome }).from(usuarios).where(eq(usuarios.id, id)).get();
  if (!atual) throw notFound('Usuário não encontrado');
  const senha = senhaEscolhida ?? gerarSenhaProvisoria(obterConfig().senha_tamanho_minimo);
  if (senhaEscolhida !== undefined) exigirSenhaValida(senha, atual);
  db.update(usuarios)
    .set({
      senha_hash: await hashSenha(senha),
      trocar_senha: true,
      provisoria_expira_em: expiracaoProvisoria(),
      atualizado_em: agoraSql(),
    })
    .where(eq(usuarios.id, id))
    .run();
  encerrarSessoesDoUsuario(id);
  return senha;
}
