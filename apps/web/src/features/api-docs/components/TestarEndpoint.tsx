import { useState } from 'react';
import { Check, Copy, Loader2, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Endpoint } from '../lib/catalogo';

type Resultado = { status: number; ms: number; texto: string; truncado: boolean; ok: boolean };

const LIMITE = 20_000;

/** Executa uma requisição GET de verdade e mostra o resultado. Só leitura. */
export function TestarEndpoint({ ep, base }: { ep: Endpoint; base: string }) {
  const [path, setPath] = useState<Record<string, string>>(
    () => Object.fromEntries((ep.path ?? []).map((p) => [p.nome, p.exemplo ?? ''])),
  );
  const [query, setQuery] = useState<Record<string, string>>(
    () => Object.fromEntries((ep.query ?? []).map((p) => [p.nome, p.exemplo ?? ''])),
  );
  const [carregando, setCarregando] = useState(false);
  const [res, setRes] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const faltando = (ep.path ?? []).some((p) => !path[p.nome]?.trim()) ||
    (ep.query ?? []).some((p) => p.obrigatorio && !query[p.nome]?.trim());

  function montarUrl(): string {
    let rota = ep.rota;
    for (const p of ep.path ?? []) rota = rota.replace(`:${p.nome}`, encodeURIComponent(path[p.nome]!.trim()));
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) if (v.trim() !== '') qs.set(k, v.trim());
    const s = qs.toString();
    return `${base}${rota}${s ? `?${s}` : ''}`;
  }

  async function executar() {
    setCarregando(true);
    setErro(null);
    setRes(null);
    const inicio = performance.now();
    try {
      const r = await fetch(montarUrl(), { credentials: 'include' });
      const bruto = await r.text();
      let texto = bruto;
      try {
        texto = JSON.stringify(JSON.parse(bruto), null, 2);
      } catch {
        /* não é JSON: mostra como veio */
      }
      setRes({
        status: r.status,
        ok: r.ok,
        ms: Math.round(performance.now() - inicio),
        texto: texto.length > LIMITE ? texto.slice(0, LIMITE) : texto,
        truncado: texto.length > LIMITE,
      });
    } catch {
      setErro('Não foi possível chamar a API. Ela está ligada e o endereço está certo?');
    } finally {
      setCarregando(false);
    }
  }

  async function copiar() {
    if (!res) return;
    try {
      await navigator.clipboard.writeText(res.texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* clipboard bloqueado */
    }
  }

  const campos = [
    ...(ep.path ?? []).map((p) => ({ ...p, grupo: 'path' as const })),
    ...(ep.query ?? []).map((p) => ({ ...p, grupo: 'query' as const })),
  ];

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-accent/25 bg-accent/[0.03] p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.625rem] font-bold uppercase tracking-wider text-accent">Testar agora</span>
        <span className="text-[0.5625rem] text-text-ter">Só leitura: nada é alterado</span>
      </div>

      {campos.length > 0 && (
        <div className="grid grid-cols-2 gap-1.5">
          {campos.map((c) => (
            <label key={`${c.grupo}-${c.nome}`} className="flex flex-col gap-0.5">
              <span className="font-mono text-[0.59375rem] text-text-sec">
                {c.nome}
                {(c.grupo === 'path' || c.obrigatorio) && <span className="text-d"> *</span>}
                <span className="ml-1 font-sans text-[0.5625rem] text-text-ter">{c.tipo}</span>
              </span>
              <input
                value={c.grupo === 'path' ? path[c.nome] ?? '' : query[c.nome] ?? ''}
                onChange={(e) =>
                  c.grupo === 'path'
                    ? setPath((s) => ({ ...s, [c.nome]: e.target.value }))
                    : setQuery((s) => ({ ...s, [c.nome]: e.target.value }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !faltando && !carregando) void executar();
                }}
                placeholder={c.grupo === 'path' ? 'obrigatório' : 'opcional'}
                className="rounded border border-border bg-card px-2 py-1 font-mono text-[0.65625rem] text-text outline-none focus:border-accent"
              />
            </label>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void executar()}
          disabled={faltando || carregando}
          className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-[0.65625rem] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-40"
        >
          {carregando ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
          Executar
        </button>
        {res && (
          <>
            <span
              className={cn(
                'rounded px-1.5 py-0.5 font-mono text-[0.625rem] font-bold',
                res.ok ? 'bg-a/15 text-[#376F51]' : 'bg-d/15 text-d',
              )}
            >
              {res.status}
            </span>
            <span className="text-[0.625rem] text-text-ter">{res.ms} ms</span>
            <button
              type="button"
              onClick={() => void copiar()}
              className="ml-auto flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[0.59375rem] font-semibold text-text-sec transition hover:border-accent hover:text-accent"
            >
              {copiado ? <Check size={10} className="text-[#376F51]" /> : <Copy size={10} />}
              {copiado ? 'Copiado' : 'Copiar'}
            </button>
          </>
        )}
      </div>

      {erro && <div className="text-[0.65625rem] text-d">{erro}</div>}

      {res && (
        <div>
          <pre className="max-h-44 overflow-auto lg:max-h-72 rounded border border-border-sub bg-card p-2.5 font-mono text-[0.59375rem] leading-relaxed text-text">
            {res.texto || '(resposta vazia)'}
          </pre>
          {res.truncado && (
            <p className="mt-1 text-[0.59375rem] text-text-ter">Resposta longa: mostrando só o começo.</p>
          )}
        </div>
      )}
    </div>
  );
}
