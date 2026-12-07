import type { MiddlewareHandler, ErrorHandler } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { AppError } from './errors.js';
import { log } from './log.js';

/**
 * Origens autorizadas pelo CORS: `CORS_ORIGINS` (lista separada por vírgula)
 * ou, sem ela, o frontend em desenvolvimento. Requisições sem `Origin`
 * (curl, servidor a servidor) não passam por CORS e continuam funcionando.
 */
const ORIGENS_PADRAO = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function origensPermitidas(): string[] {
  const env = process.env.CORS_ORIGINS;
  if (!env) return ORIGENS_PADRAO;
  return env
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

export const corsMw = (): MiddlewareHandler => {
  const permitidas = origensPermitidas();
  return cors({
    origin: (origin) => (permitidas.includes(origin) ? origin : null),
    credentials: true,
  });
};

/** Limites de tamanho do corpo: 1 MB em geral, 20 MB nas importações. */
const LIMITE_PADRAO = 1024 * 1024;
const LIMITE_IMPORTACAO = 20 * 1024 * 1024;

const limitar = (maxSize: number) =>
  bodyLimit({
    maxSize,
    onError: (c) =>
      c.json(
        {
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: `Corpo da requisição maior que o limite de ${Math.round(maxSize / 1024 / 1024)} MB`,
          },
        },
        413,
      ),
  });

export const bodyLimitMw = (): MiddlewareHandler => {
  const padrao = limitar(LIMITE_PADRAO);
  const importacao = limitar(LIMITE_IMPORTACAO);
  return (c, next) => (c.req.path.startsWith('/imports') ? importacao(c, next) : padrao(c, next));
};

type IssueZod = { path?: Array<string | number>; message?: string };

/**
 * Reconhece ZodError sem `instanceof`: `@force/shared` usa zod 3 e a API usa
 * zod 4, e as duas classes `ZodError` não são a mesma.
 */
function issuesDeZod(err: unknown): IssueZod[] | null {
  if (!(err instanceof Error) || !/ZodError$/.test(err.name)) return null;
  const issues = (err as { issues?: unknown }).issues;
  return Array.isArray(issues) ? (issues as IssueZod[]) : null;
}

export const errorHandler: ErrorHandler = (err, c) => {
  const issues = issuesDeZod(err);
  if (issues) {
    const detalhes = issues.map((i) => ({
      campo: (i.path ?? []).join('.'),
      mensagem: i.message ?? 'inválido',
    }));
    const resumo = detalhes
      .map((d) => (d.campo ? `${d.campo}: ${d.mensagem}` : d.mensagem))
      .join('; ');
    return c.json(
      { error: { code: 'VALIDATION_ERROR', message: resumo || 'Dados inválidos', details: detalhes } },
      400,
    );
  }

  if (err instanceof AppError) {
    return c.json(
      { error: { code: err.code, message: err.message, details: err.details } },
      err.status as 400,
    );
  }
  log.erro('Erro não tratado', err);
  return c.json(
    { error: { code: 'INTERNAL', message: 'Erro interno' } },
    500,
  );
};