import type { Metodo } from './catalogo';

export const COR_METODO: Record<Metodo, string> = {
  GET: 'bg-a/15 text-[#376F51]',
  POST: 'bg-accent/15 text-accent',
  PUT: 'bg-c/20 text-[#8F6D2E]',
  PATCH: 'bg-c/20 text-[#8F6D2E]',
  DELETE: 'bg-d/15 text-d',
};

export function curlDe(opts: {
  metodo: Metodo;
  url: string;
  corpo?: unknown;
  multipart?: boolean;
}): string {
  const partes = [`curl -X ${opts.metodo} "${opts.url}"`];
  if (opts.multipart) partes.push('-F "file=@planilha.xlsx"');
  else if (opts.corpo !== undefined) {
    partes.push('-H "Content-Type: application/json"');
    partes.push(`-d '${JSON.stringify(opts.corpo)}'`);
  }
  return partes.join(' \\\n  ');
}
