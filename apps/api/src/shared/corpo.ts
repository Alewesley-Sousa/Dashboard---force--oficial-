import type { Context } from 'hono';
import type { ZodType } from 'zod';
import { badRequest } from './errors.js';

/** Lê o corpo JSON e valida com o schema. Erro de formato vira 400; erro de campo vira VALIDATION_ERROR. */
export async function lerCorpo<T>(c: Context, schema: ZodType<T>): Promise<T> {
  const bruto = await c.req.json().catch(() => {
    throw badRequest('Corpo da requisição não é um JSON válido');
  });
  return schema.parse(bruto);
}
