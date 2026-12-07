import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { db } from '@force/db/client';
import { sessoes, usuarios } from '@force/db/schema';
import { AppError } from '../../shared/errors.js';
import { agoraSql } from '../../shared/agora-sql.js';
import { registrarAuditoria } from '../auditoria/auditoria.service.js';
import { obterConfig } from '../configuracoes/configuracoes.service.js';
import { hashFalso, hashSenha, verificarSenha } from './senha.js';
import type { UsuarioSessao } from './tipos.js';

export const COOKIE_SESSAO = 'force_sessao';

/** Duração da sessão em horas (`SESSAO_HORAS`, padrão 12, entre 1 e 72). */
export function horasDeSessao(): number {
  const n = Number(process.env.SESSAO_HORAS);
  return Number.isFinite(n) && n >= 1 ? Math.min(72, Math.floor(n)) : 12;
}

const formatoSql = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');
const deSql = (v: string) => new Date(`${v.replace(' ', 'T')}Z`).getTime();
const hashDoToken = (token: string) => createHash('sha256').update(token).digest('hex');

/* ---------- limite de tentativas (em memória: zera ao reiniciar a API) ---------- */

const JANELA_MS = 15 * 60_000;
const MAX_POR_LOGIN = 5;
const MAX_POR_IP = 30;
const falhas = new Map<string, number[]>();

function recentes(chave: string): number[] {
  const agora = Date.now();
  const lista = (falhas.get(chave) ?? []).filter((t) => agora - t < JANELA_MS);
  if (lista.length) falhas.set(chave, lista);
  else falhas.delete(chave);
  return lista;
}

function verificarBloqueio(login: string, ip: string) {
  if (recentes(`l:${login}|${ip}`).length >= MAX_POR_LOGIN || recentes(`i:${ip}`).length >= MAX_POR_IP) {
    throw new AppError(429, 'MUITAS_TENTATIVAS', 'Muitas tentativas de login. Aguarde alguns minutos e tente de novo.');
  }
}

function registrarFalha(login: string, ip: string) {
  if (falhas.size > 5000) falhas.clear();
  for (const chave of [`l:${login}|${ip}`, `i:${ip}`]) falhas.set(chave, [...recentes(chave), Date.now()]);
}

export function limparBloqueios() {
  falhas.clear();
}

/* ---------- sessões ---------- */

export function criarSessao(usuarioId: number, ip: string, agente: string | undefined) {
  const token = randomBytes(32).toString('base64url');
  db.delete(sessoes).where(lt(sessoes.expira_em, formatoSql(new Date()))).run();
  db.insert(sessoes)
    .values({
      token_hash: hashDoToken(token),
      usuario_id: usuarioId,
      expira_em: formatoSql(new Date(Date.now() + horasDeSessao() * 3_600_000)),
      ip,
      agente: agente?.slice(0, 200),
    })
    .run();
  return token;
}

export function buscarUsuarioDaSessao(token: string): UsuarioSessao | null {
  const linha = db
    .select({
      id: usuarios.id,
      login: usuarios.login,
      nome: usuarios.nome,
      perfil: usuarios.perfil,
      trocar_senha: usuarios.trocar_senha,
      ativo: usuarios.ativo,
      sessao_id: sessoes.id,
      criado_em: sessoes.criado_em,
      ultimo_uso_em: sessoes.ultimo_uso_em,
    })
    .from(sessoes)
    .innerJoin(usuarios, eq(usuarios.id, sessoes.usuario_id))
    .where(and(eq(sessoes.token_hash, hashDoToken(token)), gt(sessoes.expira_em, formatoSql(new Date()))))
    .get();
  if (!linha || !linha.ativo) return null;

  // Limite de inatividade: sem uso por tempo demais, a sessão cai (OWASP/NIST pedem timeout por inatividade).
  const ultimoUso = deSql(linha.ultimo_uso_em ?? linha.criado_em);
  const inativa = obterConfig().sessao_inativa_minutos;
  if (inativa > 0 && Date.now() - ultimoUso > inativa * 60_000) {
    db.delete(sessoes).where(eq(sessoes.id, linha.sessao_id)).run();
    return null;
  }
  // Só grava a atividade a cada minuto: evita uma escrita por requisição.
  if (Date.now() - ultimoUso > 60_000) {
    db.update(sessoes).set({ ultimo_uso_em: formatoSql(new Date()) }).where(eq(sessoes.id, linha.sessao_id)).run();
  }
  const { ativo: _ativo, sessao_id: _s, criado_em: _c, ultimo_uso_em: _u, ...usuario } = linha;
  return usuario;
}

export function encerrarSessao(token: string) {
  db.delete(sessoes).where(eq(sessoes.token_hash, hashDoToken(token))).run();
}

/** Encerra as sessões do usuário (todas, ou todas menos a informada). */
export function encerrarSessoesDoUsuario(usuarioId: number, manterToken?: string) {
  const cond = manterToken
    ? and(eq(sessoes.usuario_id, usuarioId), ne(sessoes.token_hash, hashDoToken(manterToken)))
    : eq(sessoes.usuario_id, usuarioId);
  db.delete(sessoes).where(cond).run();
}

/* ---------- login ---------- */

export const normalizarLogin = (login: string) => login.trim().toLowerCase();

export async function entrar(loginBruto: string, senha: string, ip: string, agente: string | undefined) {
  const login = normalizarLogin(loginBruto);
  verificarBloqueio(login, ip);

  const usuario = db.select().from(usuarios).where(eq(usuarios.login, login)).get();
  // Sempre calcula um hash, exista ou não o usuário, para não revelar quais logins existem pelo tempo de resposta.
  const confere = await verificarSenha(senha, usuario?.senha_hash ?? (await hashFalso()));

  if (!usuario || !usuario.ativo || !confere) {
    registrarFalha(login, ip);
    registrarAuditoria({
      evento: 'login_falhou',
      usuario_login: login.slice(0, 64),
      ip,
      detalhes: { resumo: `Tentativa de login sem sucesso para "${login.slice(0, 64)}"` },
    });
    throw new AppError(401, 'CREDENCIAIS_INVALIDAS', 'Login ou senha incorretos');
  }

  // Senha provisória vencida: só avisa depois de a senha estar certa, para não revelar quais logins existem.
  if (usuario.trocar_senha && usuario.provisoria_expira_em && deSql(usuario.provisoria_expira_em) < Date.now()) {
    registrarAuditoria({
      evento: 'login_falhou',
      usuario_id: usuario.id,
      usuario_login: usuario.login,
      ip,
      detalhes: { resumo: `${usuario.nome} tentou entrar com a senha provisória vencida` },
    });
    throw new AppError(401, 'SENHA_PROVISORIA_VENCIDA', 'Sua senha provisória venceu. Peça uma nova ao administrador.');
  }

  db.update(usuarios).set({ ultimo_login_em: agoraSql() }).where(eq(usuarios.id, usuario.id)).run();
  const token = criarSessao(usuario.id, ip, agente);
  registrarAuditoria({
    evento: 'login',
    usuario_id: usuario.id,
    usuario_login: usuario.login,
    ip,
    detalhes: { resumo: `${usuario.nome} entrou no sistema` },
  });

  const sessao: UsuarioSessao = {
    id: usuario.id,
    login: usuario.login,
    nome: usuario.nome,
    perfil: usuario.perfil,
    trocar_senha: usuario.trocar_senha,
  };
  return { token, usuario: sessao };
}

export async function alterarPropriaSenha(
  usuario: UsuarioSessao,
  senhaAtual: string,
  senhaNova: string,
  tokenAtual: string | undefined,
  ip: string,
) {
  const linha = db.select().from(usuarios).where(eq(usuarios.id, usuario.id)).get();
  if (!linha || !(await verificarSenha(senhaAtual, linha.senha_hash))) {
    throw new AppError(400, 'SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta');
  }
  db.update(usuarios)
    .set({ senha_hash: await hashSenha(senhaNova), trocar_senha: false, provisoria_expira_em: null, atualizado_em: agoraSql() })
    .where(eq(usuarios.id, usuario.id))
    .run();
  encerrarSessoesDoUsuario(usuario.id, tokenAtual);
  registrarAuditoria({
    evento: 'senha_alterada',
    usuario_id: usuario.id,
    usuario_login: usuario.login,
    ip,
    detalhes: { resumo: `${usuario.nome} alterou a própria senha` },
  });
}
