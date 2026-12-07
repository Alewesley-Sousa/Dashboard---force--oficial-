import { Hono } from 'hono';
import { z } from 'zod';
import { PERFIS } from '@force/db/schema';
import { lerCorpo } from '../../shared/corpo.js';
import { badRequest } from '../../shared/errors.js';
import { SENHA_MAX } from '../auth/senha.js';
import { atualizarUsuario, criarUsuario, listarUsuarios, redefinirSenha } from './usuarios.service.js';

/** Só administradores (veja `auth/politica.ts`). */
const r = new Hono();

const CriarSchema = z.object({
  login: z.string().min(1).max(64),
  nome: z.string().min(1).max(120),
  perfil: z.enum(PERFIS),
  senha: z.string().max(SENHA_MAX),
});
const AtualizarSchema = z
  .object({ nome: z.string().min(1).max(120), perfil: z.enum(PERFIS), ativo: z.boolean() })
  .partial();
const SenhaSchema = z.object({ senha: z.string().max(SENHA_MAX) });

function idDaRota(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Identificador inválido');
  return id;
}

r.get('/', (c) => c.json({ itens: listarUsuarios() }));

r.post('/', async (c) => c.json(await criarUsuario(await lerCorpo(c, CriarSchema)), 201));

r.patch('/:id', async (c) =>
  c.json(atualizarUsuario(idDaRota(c.req.param('id')), c.get('usuario').id, await lerCorpo(c, AtualizarSchema))),
);

r.post('/:id/senha', async (c) => {
  const { senha } = await lerCorpo(c, SenhaSchema);
  await redefinirSenha(idDaRota(c.req.param('id')), senha);
  return c.json({ ok: true });
});

export default r;
