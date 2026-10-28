export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const notFound = (msg = 'Recurso não encontrado') =>
  new AppError(404, 'NOT_FOUND', msg);

export const badRequest = (msg: string, details?: unknown) =>
  new AppError(400, 'BAD_REQUEST', msg, details);

export const conflito = (msg: string) =>
  new AppError(409, 'CONFLICT', msg);

export const inativo = (msg: string) =>
  new AppError(409, 'INATIVO', msg);