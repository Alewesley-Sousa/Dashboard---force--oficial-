import type { MiddlewareHandler } from 'hono';
import { ipDoCliente } from '../../shared/seguranca.js';
import { descrever } from './descrever.js';
import { registrarAuditoria } from './auditoria.service.js';

const ESCRITA = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Registra toda alteração feita na API (quem, o quê, quando, de onde e se deu certo).
 * Entra depois da autenticação. Não grava o corpo da requisição, para não vazar dados sensíveis.
 * Login, logout e troca de senha são registrados pelas próprias rotas de `/auth`.
 */
export const auditarMw = (): MiddlewareHandler => async (c, next) => {
  await next();

  const metodo = c.req.method;
  const caminho = c.req.path;
  if (!ESCRITA.has(metodo) || caminho.startsWith('/auth/')) return;
  if (c.res.status === 401) return; // sem login não há "quem": evita encher a tabela com tentativas anônimas

  const usuario = c.get('usuario');
  const d = descrever(metodo, caminho);
  const status = c.res.status;
  const falhou = status >= 400;

  registrarAuditoria({
    evento: 'requisicao',
    usuario_id: usuario?.id ?? null,
    usuario_login: usuario?.login ?? null,
    metodo,
    rota: d.rota,
    caminho,
    status,
    entidade: d.entidade,
    codigo: d.codigo,
    ip: ipDoCliente(c),
    detalhes: { resumo: falhou ? `${d.resumo} (não concluído: ${status})` : d.resumo },
  });
};
