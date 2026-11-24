import { Hono } from 'hono';
import { badRequest } from '../../shared/errors.js';
import { CAMPOS_SINCRONIZAVEIS, ENTIDADES_SYNC } from '@force/shared';
import {
  aplicarAusentesEmLote,
  enviarAusenteParaLixeira,
  listarAusentes,
  manterAusente,
  reabrirAusente,
} from './ausentes.js';
import {
  aceitarMudanca,
  aceitarTodas,
  listarMudancas,
  obterCamposRigidos,
  rejeitarMudanca,
  rejeitarTodas,
  salvarCamposRigidos,
} from './rigidez.js';
import { statusSincronizacao } from './sincronizacao.service.js';

const r = new Hono();

function idDaRota(valor: string): number {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw badRequest('Identificador inválido');
  return id;
}

r.get('/status', (c) => c.json(statusSincronizacao()));

/* ---------- itens ausentes da planilha ---------- */

r.get('/ausentes', (c) => c.json(listarAusentes()));
r.post('/ausentes/lote', async (c) => {
  const corpo = (await c.req.json().catch(() => null)) as { ids?: unknown; acao?: unknown } | null;
  const ids = Array.isArray(corpo?.ids) ? corpo.ids.filter((n): n is number => Number.isInteger(n) && n > 0) : [];
  const acao = corpo?.acao;
  if (ids.length === 0 || (acao !== 'manter' && acao !== 'reabrir' && acao !== 'lixeira')) {
    throw badRequest('Envie { ids: number[], acao: "manter" | "reabrir" | "lixeira" }');
  }
  return c.json(aplicarAusentesEmLote(ids, acao));
});
r.post('/ausentes/:id/manter', (c) => {
  manterAusente(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});
r.post('/ausentes/:id/reabrir', (c) => {
  reabrirAusente(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});
r.post('/ausentes/:id/lixeira', (c) => {
  enviarAusenteParaLixeira(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});

/* ---------- mudanças em campos rígidos ---------- */

r.get('/mudancas', (c) => c.json({ itens: listarMudancas() }));
r.post('/mudancas/aceitar-todas', (c) => c.json({ total: aceitarTodas() }));
r.post('/mudancas/rejeitar-todas', (c) => c.json({ total: rejeitarTodas() }));
r.post('/mudancas/:id/aceitar', (c) => {
  aceitarMudanca(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});
r.post('/mudancas/:id/rejeitar', (c) => {
  rejeitarMudanca(idDaRota(c.req.param('id')));
  return c.json({ ok: true });
});

/* ---------- campos rígidos (configuração) ---------- */

r.get('/campos-rigidos', (c) =>
  c.json({ rigidos: obterCamposRigidos(), opcoes: CAMPOS_SINCRONIZAVEIS, entidades: ENTIDADES_SYNC }),
);
r.put('/campos-rigidos', async (c) => {
  const corpo = await c.req.json().catch(() => null);
  if (!corpo || typeof corpo !== 'object') throw badRequest('Envie { ativo: [...], sub_ativo: [...], pneu: [...] }');
  return c.json({ rigidos: salvarCamposRigidos(corpo) });
});

export default r;
