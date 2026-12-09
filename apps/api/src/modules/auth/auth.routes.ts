import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import { lerCorpo } from '../../shared/corpo.js';
import { caminhoDoCookie, ipDoCliente, requisicaoSegura } from '../../shared/seguranca.js';
import { registrarAuditoria } from '../auditoria/auditoria.service.js';
import { alterarPropriaSenha, COOKIE_SESSAO, encerrarSessao, entrar, horasDeSessao } from './auth.service.js';
import { opcoesDeSenha } from '../usuarios/usuarios.service.js';
import { erroDeSenha, SENHA_MAX } from './senha.js';

const r = new Hono();

const LoginSchema = z.object({ login: z.string().min(1).max(64), senha: z.string().min(1).max(SENHA_MAX) });
const SenhaSchema = z.object({ senha_atual: z.string().min(1).max(SENHA_MAX), senha_nova: z.string().max(SENHA_MAX) });

r.post('/login', async (c) => {
  const { login, senha } = await lerCorpo(c, LoginSchema);
  const { token, usuario } = await entrar(login, senha, ipDoCliente(c), c.req.header('user-agent'));
  setCookie(c, COOKIE_SESSAO, token, {
    httpOnly: true,
    sameSite: 'Lax',
    path: caminhoDoCookie(),
    secure: requisicaoSegura(c),
    maxAge: horasDeSessao() * 3600,
  });
  return c.json({ usuario });
});

r.post('/logout', (c) => {
  const token = getCookie(c, COOKIE_SESSAO);
  if (token) encerrarSessao(token);
  const usuario = c.get('usuario');
  registrarAuditoria({
    evento: 'logout',
    usuario_id: usuario.id,
    usuario_login: usuario.login,
    ip: ipDoCliente(c),
    detalhes: { resumo: `${usuario.nome} saiu do sistema` },
  });
  deleteCookie(c, COOKIE_SESSAO, { path: caminhoDoCookie() });
  return c.json({ ok: true });
});

// Regras de senha para a tela mostrar (inclusive na troca obrigatória).
r.get('/politica-senha', (c) => c.json({ minimo: opcoesDeSenha().minimo }));

r.get('/eu', (c) => c.json({ usuario: c.get('usuario') }));

r.post('/senha', async (c) => {
  const corpo = await lerCorpo(c, SenhaSchema);
  const usuarioAtual = c.get('usuario');
  const erro = erroDeSenha(corpo.senha_nova, opcoesDeSenha({ login: usuarioAtual.login, nome: usuarioAtual.nome }));
  if (erro) return c.json({ error: { code: 'SENHA_FRACA', message: erro } }, 400);
  if (corpo.senha_nova === corpo.senha_atual) {
    return c.json({ error: { code: 'SENHA_FRACA', message: 'A nova senha precisa ser diferente da atual' } }, 400);
  }
  await alterarPropriaSenha(c.get('usuario'), corpo.senha_atual, corpo.senha_nova, getCookie(c, COOKIE_SESSAO), ipDoCliente(c));
  return c.json({ ok: true });
});

export default r;
