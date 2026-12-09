import type { Context, MiddlewareHandler } from 'hono';
import { getConnInfo } from '@hono/node-server/conninfo';
import { secureHeaders } from 'hono/secure-headers';
import { AppError } from './errors.js';
import { origensPermitidas } from './middleware.js';

/** Só confie em X-Forwarded-* se a API estiver atrás de um proxy seu (CONFIAR_PROXY=true). */
export const confiarNoProxy = () => process.env.CONFIAR_PROXY === 'true';

/**
 * Caminho público do app (ex.: `/gestao-ativos`), para o cookie de sessão valer só nele.
 * O proxy remove o prefixo antes de chegar à API; sem `CAMINHO_PUBLICO`, vale `/`.
 */
export function caminhoDoCookie(env: NodeJS.ProcessEnv = process.env): string {
  const limpo = (env.CAMINHO_PUBLICO ?? '').trim().replace(/^\/+|\/+$/g, '');
  return limpo ? `/${limpo}` : '/';
}

export function ipDoCliente(c: Context): string {
  if (confiarNoProxy()) {
    const encaminhado = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
    if (encaminhado) return encaminhado;
  }
  try {
    return getConnInfo(c).remote.address ?? 'desconhecido';
  } catch {
    return 'desconhecido';
  }
}

export function requisicaoSegura(c: Context): boolean {
  if (c.req.url.startsWith('https:')) return true;
  return confiarNoProxy() && c.req.header('x-forwarded-proto') === 'https';
}

/** Cabeçalhos de segurança padrão (HSTS fica a cargo do proxy HTTPS). */
export const cabecalhosMw = (): MiddlewareHandler =>
  secureHeaders({ crossOriginResourcePolicy: false, strictTransportSecurity: false });

const METODOS_ESCRITA = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Protege contra CSRF: uma escrita só passa se vier de uma origem conhecida
 * (a lista do CORS ou o próprio endereço do servidor). Requisições sem `Origin`
 * (curl, scripts) seguem, mas navegadores sempre enviam `Origin` em escritas.
 */
export const origemMw = (): MiddlewareHandler => {
  const permitidas = origensPermitidas();
  return async (c, next) => {
    if (!METODOS_ESCRITA.has(c.req.method)) return next();

    if (c.req.header('sec-fetch-site') === 'cross-site' && !c.req.header('origin')) {
      throw new AppError(403, 'ORIGEM_NEGADA', 'Requisição entre sites não permitida');
    }

    const origem = c.req.header('origin');
    if (!origem) return next();
    if (permitidas.includes(origem)) return next();

    const host = (confiarNoProxy() && c.req.header('x-forwarded-host')) || c.req.header('host');
    try {
      if (host && new URL(origem).host === host) return next();
    } catch {
      /* Origin inválido: cai na recusa */
    }
    throw new AppError(403, 'ORIGEM_NEGADA', 'Origem não permitida para esta operação');
  };
};
