import { Hono } from 'hono';
import {
  importarAtivos,
  importarSubAtivos,
  importarPneus,
  importarEventos,
} from './imports.service.js';
import { badRequest } from '../../shared/errors.js';

const imports = new Hono();

async function lerCSV(c: any): Promise<string> {
  const ct = c.req.header('content-type') ?? '';

  // 1) Multipart com arquivo
  if (ct.includes('multipart/form-data')) {
    const body = await c.req.parseBody();
    const file = body['file'];
    if (!file || typeof file === 'string') {
      throw badRequest('Envie um arquivo no campo "file"');
    }
    return await (file as File).text();
  }

  // 2) JSON { "csv": "..." }  — tolerante: se não for JSON válido, trata como CSV
  if (ct.includes('application/json')) {
    const raw = await c.req.text();
    try {
      const body = JSON.parse(raw);
      if (typeof body?.csv === 'string') return body.csv;
    } catch {
      // ignora — provavelmente o cliente mandou CSV com Content-Type errado
    }
    // Fallback: se o corpo parece CSV, usa como CSV
    if (raw.trim().length > 0 && raw.includes(',')) return raw;
    throw badRequest(
      'Body inválido. Use multipart/form-data com "file", ' +
      'application/json com { "csv": "..." }, ou text/csv com o CSV no corpo.',
    );
  }

  // 3) Texto puro / text/csv
  return await c.req.text();
}

imports.post('/ativos', async (c) => c.json(importarAtivos(await lerCSV(c))));
imports.post('/sub-ativos', async (c) => c.json(importarSubAtivos(await lerCSV(c))));
imports.post('/pneus', async (c) => c.json(importarPneus(await lerCSV(c))));
imports.post('/eventos', async (c) => c.json(importarEventos(await lerCSV(c))));

export default imports;