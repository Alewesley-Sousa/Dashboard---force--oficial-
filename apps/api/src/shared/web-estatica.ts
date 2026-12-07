import { existsSync, statSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Hono } from 'hono';

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

/** Pasta do build da web (`WEB_DIST` ou `apps/web/dist`); null se ainda não foi gerado. */
export function pastaDaWeb(): string | null {
  const padrao = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../web/dist');
  const dir = path.resolve(process.env.WEB_DIST?.trim() || padrao);
  return existsSync(path.join(dir, 'index.html')) ? dir : null;
}

/**
 * Servidor único: a API fica em `/api/*` (o prefixo é removido antes de chegar às rotas, então
 * nada na API muda) e o resto entrega os arquivos da web, com `index.html` de volta para rotas do React.
 */
// Tipo mínimo de propósito: OpenAPIHono e Hono têm assinaturas de `fetch` incompatíveis entre si.
export interface AppComFetch {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetch: (request: Request, env?: any) => Response | Promise<Response>;
}

export function comWeb(api: AppComFetch, dir: string): Hono {
  const raiz = new Hono();

  raiz.all('/api/*', (c) => {
    const url = new URL(c.req.url);
    url.pathname = url.pathname.slice('/api'.length) || '/';
    const bruto = c.req.raw;
    const semCorpo = bruto.method === 'GET' || bruto.method === 'HEAD';
    const init: RequestInit & { duplex?: 'half' } = {
      method: bruto.method,
      headers: bruto.headers,
      body: semCorpo ? undefined : bruto.body,
      duplex: 'half',
    };
    return api.fetch(new Request(url, init), c.env);
  });

  raiz.on(['GET', 'HEAD'], '*', (c) => {
    let pedido = '/';
    try {
      pedido = decodeURIComponent(new URL(c.req.url).pathname);
    } catch {
      return c.text('Requisição inválida', 400);
    }
    const alvo = path.resolve(dir, '.' + pedido);
    const dentro = alvo === dir || alvo.startsWith(dir + path.sep);
    let arquivo = path.join(dir, 'index.html');
    if (dentro && existsSync(alvo) && statSync(alvo).isFile()) arquivo = alvo;
    else if (path.extname(pedido)) return c.text('Não encontrado', 404);

    const ehAsset = arquivo.startsWith(path.join(dir, 'assets') + path.sep);
    return new Response(c.req.method === 'HEAD' ? null : readFileSync(arquivo), {
      headers: {
        'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream',
        'Cache-Control': ehAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      },
    });
  });

  return raiz;
}
