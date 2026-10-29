import { Hono } from 'hono';
import { FiltrosSchema } from './dashboard.schemas.js';
import * as service from './dashboard.service.js';
import { notificacoesRouter } from './notificacoes.js';

const dashboard = new Hono();

function parseFiltros(c: any) {
  return FiltrosSchema.parse({
    contrato: c.req.query('contrato') || undefined,
    classe: c.req.query('classe') || undefined,
    foco: c.req.query('foco') || undefined,
  });
}

dashboard.get('/kpis', (c) => c.json(service.obterKpis(parseFiltros(c))));
dashboard.get('/classes', (c) => c.json(service.obterClasses(parseFiltros(c))));
dashboard.get('/contratos', (c) => c.json(service.obterContratos(parseFiltros(c))));
dashboard.get('/heatmap', (c) => c.json(service.obterHeatmap(parseFiltros(c))));
dashboard.get('/disponibilidade', (c) => c.json(service.obterDisponibilidade(parseFiltros(c))));
dashboard.get('/top-ativos', (c) => c.json(service.obterTopAtivos(parseFiltros(c))));
dashboard.get('/top-subativos', (c) => c.json(service.obterTopSubativos(parseFiltros(c))));

// ↓ ajuste aqui: rota filha com prefixo
dashboard.route('/notificacoes', notificacoesRouter);

export default dashboard;