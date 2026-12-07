import { Hono } from 'hono';
import { z } from 'zod';
import { PERFIS } from '@force/db/schema';
import { lerCorpo } from '../../shared/corpo.js';
import { badRequest } from '../../shared/errors.js';
import { encerrarSessoesDoUsuario } from '../auth/auth.service.js';
import { atualizarUsuario, criarUsuario, listarUsuarios, redefinirSenha } from './usuarios.service.js';

/** A senha inicial é sempre gerada pelo servidor. Só administradores (veja `auth/politica.ts`). */
const r = new Hono();

const CriarSchema = z.object({
  login: z.string().min(1).max(64),
  nome: z.string().min(1).max(120),
  perfil: z.enum(PERFIS),
});
const AtualizarSchema = z
  .object({ nome: z.string().min(1).max(120), perfil: z.enum(PERFIS), ativo: z.boolean() })
  .partial();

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

// Esqueceu a senha: gera outra provisória (mostrada uma única vez ao admin) e exige troca no próximo login.
r.post('/:id/senha', async (c) => c.json({ senha_provisoria: await redefinirSenha(idDaRota(c.req.param('id'))) }));

// Força a saída de todos os aparelhos da pessoa (celular perdido, desligamento, suspeita de uso indevido).
r.post('/:id/encerrar-sessoes', (c) => {
  encerrarSessoesDoUsuario(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});

export default r;
