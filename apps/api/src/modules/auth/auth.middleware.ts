import type { MiddlewareHandler } from 'hono';
import { getCookie } from 'hono/cookie';
import { AppError } from '../../shared/errors.js';
import { ipDoCliente } from '../../shared/seguranca.js';
import { registrarAuditoria } from '../auditoria/auditoria.service.js';
import { buscarUsuarioDaSessao, COOKIE_SESSAO } from './auth.service.js';
import { exigenciaDaRota, perfilPermite } from './politica.js';

/** Rotas liberadas mesmo quando o usuário ainda precisa trocar a senha. */
const LIVRES_NA_TROCA = new Set(['/auth/eu', '/auth/senha', '/auth/logout', '/auth/politica-senha']);

/** Exige login e perfil adequado em tudo, menos nas rotas públicas. Coloque antes das rotas. */
export const autenticarMw = (): MiddlewareHandler => async (c, next) => {
  if (c.req.method === 'OPTIONS') return next();

  const exigencia = exigenciaDaRota(c.req.method, c.req.path);
  if (exigencia === 'publica') return next();

  const token = getCookie(c, COOKIE_SESSAO);
  const usuario = token ? buscarUsuarioDaSessao(token) : null;
  if (!usuario) throw new AppError(401, 'NAO_AUTENTICADO', 'Faça login para continuar');

  if (usuario.trocar_senha && !LIVRES_NA_TROCA.has(c.req.path)) {
    throw new AppError(403, 'TROCAR_SENHA', 'Você precisa definir uma nova senha antes de continuar');
  }
  if (!perfilPermite(usuario.perfil, exigencia)) {
    registrarAuditoria({
      evento: 'acesso_negado',
      usuario_id: usuario.id,
      usuario_login: usuario.login,
      metodo: c.req.method,
      caminho: c.req.path,
      status: 403,
      ip: ipDoCliente(c),
      detalhes: { resumo: `Tentou ${c.req.method} ${c.req.path} sem permissão (perfil ${usuario.perfil})` },
    });
    throw new AppError(403, 'SEM_PERMISSAO', 'Seu perfil não tem permissão para esta ação');
  }

  c.set('usuario', usuario);
  return next();
};
