import { z } from 'zod';
import { queryClient } from '@/lib/query-client';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type Opcoes = {
  method?: Metodo;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  schema?: z.ZodTypeAny;
};

export async function apiFetch<T>(path: string, opts: Opcoes = {}): Promise<T> {
  const { method = 'GET', body, query, schema } = opts;

  let url = `${BASE_URL}${path}`;
  if (query) {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = {};
  let payload: BodyInit | undefined;

  if (body !== undefined) {
    if (body instanceof FormData) {
      payload = body;
    } else {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
  }

  const res = await fetch(url, { method, headers, body: payload, credentials: 'include' });

  if (!res.ok) {
    // Sessão expirada: derruba o estado de login e o app volta para a tela de entrada.
    if (res.status === 401 && !path.startsWith('/auth/')) {
      queryClient.setQueryData(['auth', 'eu'], null);
    }
    let erroBody: any = null;
    try {
      erroBody = await res.json();
    } catch {
      /* ignora */
    }
    throw new ApiError(
      res.status,
      erroBody?.error?.code ?? 'HTTP_ERROR',
      erroBody?.error?.message ?? `Erro HTTP ${res.status}`,
      erroBody?.error?.details,
    );
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json();

  if (schema) {
    try {
      return schema.parse(data) as T;
    } catch (err) {
      console.error('[apiFetch] resposta não bate com o schema', err, data);
      throw new ApiError(500, 'SCHEMA_MISMATCH', 'Resposta da API em formato inesperado');
    }
  }

  return data as T;
}