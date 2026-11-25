import { useState, type ReactNode } from 'react';
import { Check, ChevronDown, Copy, Terminal } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Endpoint, Param } from '../lib/catalogo';
import { COR_METODO, curlDe } from '../lib/estilos';
import { Secao } from './Secao';
import { TestarEndpoint } from './TestarEndpoint';

/** Mostra a rota destacando os parâmetros (`:codigo`). */
function Rota({ rota }: { rota: string }) {
  return (
    <code className="min-w-0 truncate font-mono text-[0.6875rem] text-text">
      {rota.split(/(:[A-Za-z]+)/g).map((parte, i) =>
        parte.startsWith(':') ? (
          <span key={i} className="rounded bg-accent/10 px-0.5 text-accent">{parte}</span>
        ) : (
          <span key={i}>{parte}</span>
        ),
      )}
    </code>
  );
}

function Tabela({ titulo, params }: { titulo: string; params: Param[] }) {
  return (
    <div>
      <div className="mb-1 text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">{titulo}</div>
      <div className="overflow-hidden rounded border border-border-sub">
        {params.map((p, i) => (
          <div
            key={p.nome}
            className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5 px-2 py-1.5', i > 0 && 'border-t border-border-sub')}
          >
            <code className="font-mono text-[0.625rem] font-semibold text-accent">{p.nome}</code>
            <span className="text-[0.5625rem] text-text-ter">{p.tipo}</span>
            {p.obrigatorio && (
              <span className="rounded bg-d/10 px-1 text-[0.5rem] font-bold uppercase text-d">obrigatório</span>
            )}
            {p.desc && <span className="basis-full text-[0.625rem] leading-snug text-text-sec sm:basis-auto">{p.desc}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function BotaoCopiar({ texto, rotulo, icone }: { texto: string; rotulo: string; icone: ReactNode }) {
  const [copiado, setCopiado] = useState(false);
  async function copiar(e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1500);
    } catch {
      /* clipboard bloqueado */
    }
  }
  return (
    <button
      type="button"
      onClick={copiar}
      className="flex items-center gap-1 rounded border border-border bg-card px-2 py-1 text-[0.59375rem] font-semibold text-text-sec transition hover:border-accent hover:text-accent"
    >
      {copiado ? <Check size={10} className="text-[#376F51]" /> : icone}
      {copiado ? 'Copiado' : rotulo}
    </button>
  );
}

type Props = {
  ep: Endpoint;
  base: string;
  mode: 'grid' | 'list';
  aberto: boolean;
  onToggle: () => void;
};

export function EndpointCard({ ep, base, mode, aberto, onToggle }: Props) {
  const rotaExemplo = (ep.path ?? []).reduce((r, p) => r.replace(`:${p.nome}`, p.exemplo || `{${p.nome}}`), ep.rota);
  const url = `${base}${rotaExemplo}`;
  const curl = curlDe({ metodo: ep.metodo, url, corpo: ep.corpoExemplo, multipart: ep.multipart });
  const testavel = ep.metodo === 'GET' && !ep.semTeste;

  return (
    <div
      className={cn(
        'rounded-lg border bg-subcard transition-colors',
        mode === 'grid' && 'h-full',
        aberto ? 'border-accent/40 bg-card shadow-sm' : 'border-border-sub hover:border-border',
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={aberto}
        className={cn('flex w-full gap-2 px-3 py-2.5 text-left', mode === 'grid' ? 'flex-col items-stretch' : 'items-center')}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn('w-12 shrink-0 rounded px-1 py-0.5 text-center text-[0.5625rem] font-bold', COR_METODO[ep.metodo])}>
            {ep.metodo}
          </span>
          <Rota rota={ep.rota} />
          {mode === 'grid' && (
            <ChevronDown size={12} className={cn('ml-auto shrink-0 text-text-ter transition-transform', aberto && 'rotate-180')} />
          )}
        </div>
        <span className={cn('text-[0.65625rem] text-text-sec', mode === 'grid' ? 'line-clamp-2' : 'min-w-0 flex-1 truncate')}>
          {ep.resumo}
        </span>
        {mode === 'list' && (
          <ChevronDown size={12} className={cn('shrink-0 text-text-ter transition-transform', aberto && 'rotate-180')} />
        )}
      </button>

      {aberto && (
        <div className="flex flex-col gap-2.5 border-t border-border-sub px-2.5 py-2.5 lg:gap-3 lg:px-3 lg:py-3">
          {ep.desc && <p className="text-[0.6875rem] leading-snug text-text-sec">{ep.desc}</p>}
          {ep.nota && <p className="rounded bg-c/10 px-2 py-1 text-[0.625rem] text-[#8F6D2E]">{ep.nota}</p>}

          <div className="flex flex-wrap items-center gap-1.5 rounded border border-border-sub bg-subcard px-2 py-1.5">
            <code className="min-w-0 flex-1 truncate font-mono text-[0.625rem] text-text">{url}</code>
            <BotaoCopiar texto={url} rotulo="URL" icone={<Copy size={10} />} />
            <BotaoCopiar texto={curl} rotulo="curl" icone={<Terminal size={10} />} />
          </div>

          {(ep.path || ep.query || ep.body || ep.corpoExemplo !== undefined) && (
            <Secao titulo="Parâmetros e exemplo de corpo">
              {ep.path && <Tabela titulo="Parâmetros de rota" params={ep.path} />}
              {ep.query && <Tabela titulo="Parâmetros de busca (query)" params={ep.query} />}
              {ep.body && <Tabela titulo={ep.multipart ? 'Envio de arquivo (multipart/form-data)' : 'Corpo (JSON)'} params={ep.body} />}

              {ep.corpoExemplo !== undefined && (
                <div>
                  <div className="mb-1 text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">Exemplo de corpo</div>
                  <pre className="overflow-auto rounded border border-border-sub bg-subcard p-2 font-mono text-[0.59375rem] leading-relaxed text-text">
                    {JSON.stringify(ep.corpoExemplo, null, 2)}
                  </pre>
                </div>
              )}

            </Secao>
          )}

          {testavel && (
            <Secao titulo="Testar agora" destaque>
              <TestarEndpoint ep={ep} base={base} />
            </Secao>
          )}
          {!testavel && ep.metodo !== 'GET' && (
            <p className="text-[0.625rem] text-text-ter">
              Esta rota altera dados, então não há botão de teste aqui. Use o <strong>curl</strong> acima ou o Postman.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
