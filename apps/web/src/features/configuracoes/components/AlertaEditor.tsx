import { useEffect, useMemo, useRef, useState } from 'react';
import { FlaskConical, Plus, Trash2, X } from 'lucide-react';
import {
  ENTIDADES,
  MAX_CONDICOES,
  OPERADORES_POR_TIPO,
  ROTULO_COMBINADOR,
  ROTULO_OPERADOR,
  ROTULO_SEVERIDADE,
  campoDe,
  validarRegra,
  variaveisDe,
  MAX_MENSAGEM,
  type Combinador,
  type Entidade,
  type Operador,
  type Severidade,
} from '@force/shared';
import { CampoMensagem } from './CampoMensagem';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import { useTestarAlerta, type RascunhoAlerta, type ResultadoTeste } from '../hooks/useAlertas';
import {
  camposAgrupados,
  condicaoNova,
  paraRascunho,
  valorInicial,
  type CondicaoEd,
  type EstadoEditor,
} from './alerta-estado';

/* ============================================================
   COMPONENTE
   ============================================================ */

const SELECT =
  'min-w-0 rounded border border-border bg-card px-2 py-1 text-[0.6875rem] text-text outline-none focus:border-accent';

const COR_SEVERIDADE: Record<Severidade, string> = {
  info: 'border-accent/50 bg-accent/10 text-accent',
  atencao: 'border-c/50 bg-c/10 text-[#8F6D2E]',
  critico: 'border-d/50 bg-d/10 text-d',
};

type Props = {
  inicial: EstadoEditor;
  salvando: boolean;
  onSalvar: (rascunho: RascunhoAlerta & { id?: number }) => void;
  onFechar: () => void;
};

export function AlertaEditor({ inicial, salvando, onSalvar, onFechar }: Props) {
  const [e, setE] = useState<EstadoEditor>(inicial);
  const [teste, setTeste] = useState<ResultadoTeste | null>(null);
  const [erroTeste, setErroTeste] = useState<string | null>(null);
  const testar = useTestarAlerta();
  const def = ENTIDADES[e.entidade];
  const grupos = useMemo(() => camposAgrupados(e.entidade), [e.entidade]);
  const variaveis = useMemo(() => variaveisDe(e.entidade), [e.entidade]);
  const chavesVariaveis = useMemo(() => new Set(variaveis.map((v) => v.chave)), [variaveis]);
  const refMensagem = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !salvando) onFechar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [salvando, onFechar]);

  const rascunho = useMemo(() => paraRascunho(e), [e]);
  const validacao = useMemo(() => validarRegra(rascunho), [rascunho]);
  const erros = validacao.ok ? [] : validacao.erros;

  function mudou(fn: (x: EstadoEditor) => EstadoEditor) {
    setE(fn);
    setTeste(null);
    setErroTeste(null);
  }

  function trocarEntidade(entidade: Entidade) {
    mudou((x) => ({ ...x, entidade, mensagem: '', condicoes: [condicaoNova(entidade)] }));
  }

  function atualizarCondicao(i: number, parcial: Partial<CondicaoEd>) {
    mudou((x) => ({ ...x, condicoes: x.condicoes.map((c, j) => (j === i ? { ...c, ...parcial } : c)) }));
  }

  function trocarCampo(i: number, chave: string) {
    const campo = campoDe(e.entidade, chave);
    if (!campo) return;
    atualizarCondicao(i, { campo: chave, operador: OPERADORES_POR_TIPO[campo.tipo][0]!, valor: valorInicial(campo) });
  }

  function inserirVariavel(chave: string) {
    const area = refMensagem.current;
    const ficha = `{${chave}}`;
    mudou((x) => {
      const atual = x.mensagem ?? '';
      const ini = area?.selectionStart ?? atual.length;
      const fim = area?.selectionEnd ?? atual.length;
      return { ...x, mensagem: atual.slice(0, ini) + ficha + atual.slice(fim) };
    });
    requestAnimationFrame(() => area?.focus());
  }

  function executarTeste() {
    setErroTeste(null);
    testar.mutate(rascunho, {
      onSuccess: setTeste,
      onError: (err) => setErroTeste(err instanceof ApiError ? err.message : 'Não foi possível testar'),
    });
  }

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget && !salvando) onFechar();
      }}
    >
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-xl rounded-b-none border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-2xl sm:rounded-xl sm:pb-0">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <h2 className="text-[0.875rem] font-bold text-text">{e.id ? 'Editar alerta' : 'Novo alerta'}</h2>
          <button
            type="button"
            onClick={onFechar}
            className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
            aria-label="Fechar"
          >
            <X size={14} />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {/* Nome */}
          <label className="flex flex-col gap-1">
            <span className="text-[0.6875rem] font-semibold text-text">Nome do alerta</span>
            <input
              value={e.nome}
              onChange={(ev) => mudou((x) => ({ ...x, nome: ev.target.value }))}
              placeholder="Ex.: Pneu com sulco baixo em estoque"
              maxLength={80}
              className={`${SELECT} w-full py-1.5 text-[0.75rem]`}
            />
          </label>

          {/* Entidade + severidade */}
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-[0.6875rem] font-semibold text-text">O que vigiar</span>
              <select
                value={e.entidade}
                onChange={(ev) => trocarEntidade(ev.target.value as Entidade)}
                className={SELECT}
              >
                {(Object.keys(ENTIDADES) as Entidade[]).map((k) => (
                  <option key={k} value={k}>{ENTIDADES[k].label}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-1">
              <span className="text-[0.6875rem] font-semibold text-text">Severidade</span>
              <div className="flex gap-1">
                {(Object.keys(ROTULO_SEVERIDADE) as Severidade[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => mudou((x) => ({ ...x, severidade: s }))}
                    className={cn(
                      'rounded border px-2.5 py-1 text-[0.65625rem] font-semibold transition',
                      e.severidade === s ? COR_SEVERIDADE[s] : 'border-border text-text-sec hover:bg-hover',
                    )}
                  >
                    {ROTULO_SEVERIDADE[s]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Condições */}
          <div className="flex flex-col gap-2 rounded-lg border border-border-sub bg-subcard p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[0.6875rem] font-semibold text-text">
                Disparar quando um {def.label.toLowerCase()} tiver
              </span>
              {e.condicoes.length > 1 && (
                <select
                  value={e.combinador}
                  onChange={(ev) => mudou((x) => ({ ...x, combinador: ev.target.value as Combinador }))}
                  className={SELECT}
                  aria-label="Como combinar as condições"
                >
                  {(Object.keys(ROTULO_COMBINADOR) as Combinador[]).map((k) => (
                    <option key={k} value={k}>{ROTULO_COMBINADOR[k]}</option>
                  ))}
                </select>
              )}
            </div>

            {e.condicoes.map((c, i) => {
              const campo = campoDe(e.entidade, c.campo);
              if (!campo) return null;
              const semValor = c.operador === 'vazio' || c.operador === 'preenchido';
              return (
                <div key={i} className="flex flex-wrap items-center gap-1.5">
                  {i > 0 && (
                    <span className="w-6 text-center text-[0.5625rem] font-bold uppercase text-text-ter">
                      {e.combinador === 'todas' ? 'e' : 'ou'}
                    </span>
                  )}
                  <select value={c.campo} onChange={(ev) => trocarCampo(i, ev.target.value)} className={SELECT} aria-label="Campo">
                    {grupos.map(({ grupo, campos }) =>
                      grupo === null ? (
                        campos.map((f) => <option key={f.chave} value={f.chave}>{f.label}</option>)
                      ) : (
                        <optgroup key={grupo} label={grupo}>
                          {campos.map((f) => <option key={f.chave} value={f.chave}>{f.label}</option>)}
                        </optgroup>
                      ),
                    )}
                  </select>
                  <select
                    value={c.operador}
                    onChange={(ev) => atualizarCondicao(i, { operador: ev.target.value as Operador })}
                    className={SELECT}
                    aria-label="Operador"
                  >
                    {OPERADORES_POR_TIPO[campo.tipo].map((op) => (
                      <option key={op} value={op}>{ROTULO_OPERADOR[op]}</option>
                    ))}
                  </select>
                  {!semValor && campo.tipo === 'numero' && (
                    <span className="flex items-center gap-1">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={String(c.valor)}
                        onChange={(ev) => atualizarCondicao(i, { valor: ev.target.value })}
                        className={`${SELECT} w-24`}
                        aria-label="Valor"
                      />
                      {campo.unidade && <span className="text-[0.625rem] text-text-ter">{campo.unidade}</span>}
                    </span>
                  )}
                  {!semValor && campo.tipo === 'texto' && (
                    <input
                      value={String(c.valor)}
                      onChange={(ev) => atualizarCondicao(i, { valor: ev.target.value })}
                      className={`${SELECT} w-40`}
                      maxLength={100}
                      aria-label="Valor"
                    />
                  )}
                  {!semValor && campo.tipo === 'enum' && (
                    <select
                      value={String(c.valor)}
                      onChange={(ev) => atualizarCondicao(i, { valor: ev.target.value })}
                      className={SELECT}
                      aria-label="Valor"
                    >
                      {campo.opcoes?.map((o) => (
                        <option key={o.valor} value={o.valor}>{o.label}</option>
                      ))}
                    </select>
                  )}
                  {!semValor && campo.tipo === 'booleano' && (
                    <select
                      value={c.valor === true ? 'sim' : 'nao'}
                      onChange={(ev) => atualizarCondicao(i, { valor: ev.target.value === 'sim' })}
                      className={SELECT}
                      aria-label="Valor"
                    >
                      <option value="sim">sim</option>
                      <option value="nao">não</option>
                    </select>
                  )}
                  {e.condicoes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => mudou((x) => ({ ...x, condicoes: x.condicoes.filter((_, j) => j !== i) }))}
                      title="Remover condição"
                      className="flex h-6 w-6 items-center justify-center rounded text-text-sec hover:bg-d/15 hover:text-d"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                  {campo.dica && <span className="basis-full pl-7 text-[0.59375rem] text-text-ter">{campo.dica}</span>}
                </div>
              );
            })}

            {e.condicoes.length < MAX_CONDICOES && (
              <button
                type="button"
                onClick={() => mudou((x) => ({ ...x, condicoes: [...x.condicoes, condicaoNova(x.entidade)] }))}
                className="flex w-fit items-center gap-1 rounded border border-dashed border-border px-2 py-1 text-[0.65625rem] font-semibold text-text-sec transition hover:border-accent hover:text-accent"
              >
                <Plus size={11} /> Adicionar condição
              </button>
            )}
          </div>

          {/* Mensagem */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[0.6875rem] font-semibold text-text">
              Mensagem <span className="font-normal text-text-ter">(opcional)</span>
            </span>
            <CampoMensagem
              ref={refMensagem}
              valor={e.mensagem ?? ''}
              validas={chavesVariaveis}
              maxLength={MAX_MENSAGEM}
              placeholder="Ex.: Pneu {item} está com {sulco_mm} de sulco"
              onChange={(mensagem) => mudou((x) => ({ ...x, mensagem }))}
            />
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[0.59375rem] text-text-ter">Inserir:</span>
              {variaveis.map((v) => (
                <button
                  key={v.chave}
                  type="button"
                  onClick={() => inserirVariavel(v.chave)}
                  title={v.label}
                  className="rounded border border-border bg-subcard px-1.5 py-0.5 font-mono text-[0.59375rem] text-text-sec transition hover:border-accent hover:text-accent"
                >
                  {v.chave}
                </button>
              ))}
            </div>
          </div>

          {/* Teste */}
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={executarTeste}
              disabled={erros.length > 0 || testar.isPending}
              className="flex w-fit items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
            >
              <FlaskConical size={12} /> {testar.isPending ? 'Testando…' : 'Testar com os dados de hoje'}
            </button>
            {teste && (
              <div className="rounded border border-border-sub bg-subcard px-3 py-2 text-[0.6875rem] text-text">
                {teste.total === 0 ? (
                  'Nenhum item pegaria neste momento.'
                ) : (
                  <>
                    <strong>{teste.total}</strong> {def.plural} pegariam. Ex.: <span className="font-mono">{teste.amostra.join(', ')}</span>
                    {teste.total > teste.amostra.length && '…'}
                    {teste.mensagens[0] && (
                      <div className="mt-1.5 border-t border-border-sub pt-1.5 text-text-sec">
                        Prévia: <span className="text-text">{teste.mensagens[0]}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
            {erroTeste && <div className="text-[0.65625rem] text-d">{erroTeste}</div>}
          </div>

          {erros.length > 0 && e.nome.trim() !== '' && (
            <ul className="list-disc pl-4 text-[0.65625rem] text-d">
              {erros.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={onFechar}
            disabled={salvando}
            className="rounded-md border border-border px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onSalvar(rascunho)}
            disabled={erros.length > 0 || salvando}
            className="rounded-md bg-accent px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-40"
          >
            {salvando ? 'Salvando…' : e.id ? 'Salvar alerta' : 'Criar alerta'}
          </button>
        </div>
      </div>
    </div>
  );
}
