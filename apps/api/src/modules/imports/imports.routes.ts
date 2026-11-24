import { Hono } from 'hono';
import {
  importarAtivos,
  importarSubAtivos,
  importarPneus,
  importarEventos,
} from './imports.service.js';
import { importarTudo } from './imports-tudo.service.js';
import { lerPlanilha, type TipoPlanilha } from './leitor-planilha.js';
import { badRequest, conflito } from '../../shared/errors.js';
import { baixarPlanilhaGoogle, statusGoogle } from './google-sheets.js';

const imports = new Hono();

/**
 * Lê o arquivo de uma requisição individual (multipart, JSON ou texto cru)
 * e devolve uma string no formato esperado pelo `imports.service`.
 */
async function lerArquivo(c: any, tipo: TipoPlanilha): Promise<string> {
  const ct = c.req.header('content-type') ?? '';

  if (ct.includes('multipart/form-data')) {
    const body = await c.req.parseBody();
    const file = body['file'];
    if (!file || typeof file === 'string') {
      throw badRequest('Envie um arquivo no campo "file"');
    }
    const f = file as File;
    const buffer = Buffer.from(await f.arrayBuffer());
    const linhas = lerPlanilha(buffer, f.name, tipo);
    return JSON.stringify({ __linhas: linhas });
  }

  if (ct.includes('application/json')) {
    const raw = await c.req.text();
    try {
      const body = JSON.parse(raw);
      if (typeof body?.csv === 'string') return body.csv;
    } catch {
      /* cai no fallback */
    }
    if (raw.trim().length > 0 && raw.includes(',')) return raw;
    throw badRequest(
      'Body inválido. Use multipart/form-data com "file", ' +
      'application/json com { "csv": "..." }, ou text/csv com o CSV no corpo.',
    );
  }

  return await c.req.text();
}

/* ---------- Importações individuais ---------- */

imports.post('/ativos', async (c) => {
  const conteudo = await lerArquivo(c, 'ativos');
  return c.json(importarAtivos(conteudo));
});

imports.post('/sub-ativos', async (c) => {
  const conteudo = await lerArquivo(c, 'sub-ativos');
  return c.json(importarSubAtivos(conteudo));
});

imports.post('/pneus', async (c) => {
  const conteudo = await lerArquivo(c, 'pneus');
  return c.json(importarPneus(conteudo));
});

imports.post('/eventos', async (c) => {
  const conteudo = await lerArquivo(c, 'eventos');
  return c.json(importarEventos(conteudo));
});

/* ---------- Importação unificada ---------- */

imports.post('/tudo', async (c) => {
  const ct = c.req.header('content-type') ?? '';

  if (!ct.includes('multipart/form-data')) {
    throw badRequest(
      'O endpoint /imports/tudo aceita apenas arquivo via multipart/form-data no campo "file". ' +
      'Use o Postman/Gud API para enviar o .xlsx.',
    );
  }

  const body = await c.req.parseBody();
  const file = body['file'];
  if (!file || typeof file === 'string') {
    throw badRequest('Envie um arquivo no campo "file" (.xlsx ou .csv)');
  }

  const f = file as File;
  const buffer = Buffer.from(await f.arrayBuffer());

  return c.json(importarTudo(buffer, f.name));
});

/* ---------- Sincronização com o Google Sheets ---------- */

let sincronizando = false;

imports.get('/google/status', (c) => c.json(statusGoogle()));

/** Baixa a planilha configurada no Google Drive e roda a mesma importação do envio manual. */
imports.post('/google/sincronizar', async (c) => {
  if (sincronizando) throw conflito('Já existe uma sincronização em andamento.');
  sincronizando = true;
  try {
    const { buffer, nome } = await baixarPlanilhaGoogle();
    return c.json({
      origem: 'google',
      arquivo: nome,
      bytes: buffer.length,
      resultado: importarTudo(buffer, nome),
    });
  } finally {
    sincronizando = false;
  }
});

export default imports;