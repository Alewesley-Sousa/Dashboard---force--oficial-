import type { MiddlewareHandler, ErrorHandler } from 'hono';
import { cors } from 'hono/cors';
import { AppError } from './errors.js';

export const corsMw = (): MiddlewareHandler =>
  cors({
    origin: (origin) => origin ?? '*',
  });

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
  console.error('[unhandled]', err);
  return c.json(
    { error: { code: 'INTERNAL', message: 'Erro interno' } },
    500,
  );
};