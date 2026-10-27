import type { MiddlewareHandler, ErrorHandler } from 'hono';
import { cors } from 'hono/cors';
import { AppError } from './errors.js';

export const corsMw = (): MiddlewareHandler =>
  cors({
    origin: (origin) => origin ?? '*',
  });

export const errorHandler: ErrorHandler = (err, c) => {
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