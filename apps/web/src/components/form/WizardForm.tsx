import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { X, ChevronLeft, ChevronRight, SkipForward, Save } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ============================================================
   Tipos genéricos (não dependem da versão do Zod)
   ============================================================ */

type IssueErro = {
  path: PropertyKey[];
  message: string;
};

type SchemaValidavel = {
  safeParse(dados: unknown):
    | { success: true; data: unknown }
    | { success: false; error: { issues: IssueErro[] } };
};

export type Etapa = {
  id: string;
  titulo: string;
  descricao?: string;
  obrigatoria: boolean;
  campos: string[];
  conteudo: (
    dados: Record<string, unknown>,
    setCampo: (campo: string, valor: unknown) => void,
    erros: Record<string, string>,
  ) => ReactNode;
  /**
   * Validação assíncrona extra (roda depois do Zod).
   * Deve retornar `null` se está tudo certo, ou `{ campo: 'mensagem' }` se há erro.
   */
  validarEtapa?: (dados: Record<string, unknown>) => Promise<Record<string, string> | null>;
};

type Props = {
  titulo: string;
  etapas: Etapa[];
  schema: SchemaValidavel;
  dadosIniciais?: Record<string, unknown>;
  aberto: boolean;
  onFechar: () => void;
  onSalvar: (dados: Record<string, unknown>) => Promise<void>;
  modo?: 'criar' | 'editar';
};

/* ============================================================
   Helpers
   ============================================================ */

function extrairErros(
  issues: IssueErro[],
  campos?: Set<string>,
): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const issue of issues) {
    const campo = issue.path[0];
    if (typeof campo !== 'string') continue;
    if (campos && !campos.has(campo)) continue;
    if (!erros[campo]) erros[campo] = issue.message;
  }
  return erros;
}

/* ============================================================
   Componente
   ============================================================ */

export function WizardForm({
  titulo,
  etapas,
  schema,
  dadosIniciais,
  aberto,
  onFechar,
  onSalvar,
  modo = 'criar',
}: Props) {
  const [etapaAtual, setEtapaAtual] = useState(0);
  const [dados, setDados] = useState<Record<string, unknown>>(dadosIniciais ?? {});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState(false);
  const [validando, setValidando] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const dadosIniciaisStr = useMemo(
    () => JSON.stringify(dadosIniciais ?? {}),
    [dadosIniciais],
  );

  useEffect(() => {
    if (aberto) {
      setEtapaAtual(0);
      setDados(dadosIniciais ?? {});
      setErros({});
      setErroGeral(null);
      setSalvando(false);
      setValidando(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, dadosIniciaisStr]);

  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvando && !validando) onFechar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, salvando, validando, onFechar]);

  const etapa = etapas[etapaAtual];
  const total = etapas.length;
  const primeira = etapaAtual === 0;
  const ultima = etapaAtual === total - 1;
  const ocupado = salvando || validando;

  function setCampo(campo: string, valor: unknown) {
    setDados((d) => ({ ...d, [campo]: valor }));
    setErros((e) => {
      if (!e[campo]) return e;
      const { [campo]: _omitir, ...resto } = e;
      void _omitir;
      return resto;
    });
    setErroGeral(null);
  }

  async function validarEtapa(): Promise<boolean> {
    // 1) Zod
    const resultado = schema.safeParse(dados);
    if (!resultado.success) {
      const camposEtapa = new Set(etapa.campos);
      const novosErros = extrairErros(resultado.error.issues, camposEtapa);

      if (Object.keys(novosErros).length > 0) {
        setErros(novosErros);
        return false;
      }
    }

    // 2) Validação assíncrona (se a etapa tiver)
    if (etapa.validarEtapa) {
      setValidando(true);
      try {
        const errosAsync = await etapa.validarEtapa(dados);
        if (errosAsync && Object.keys(errosAsync).length > 0) {
          setErros(errosAsync);
          return false;
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Erro ao validar etapa';
        setErroGeral(msg);
        return false;
      } finally {
        setValidando(false);
      }
    }

    setErros({});
    return true;
  }

  async function proxima(pularValidacao = false) {
    if (etapa.obrigatoria && !pularValidacao) {
      const ok = await validarEtapa();
      if (!ok) return;
    }
    setEtapaAtual((n) => Math.min(n + 1, total - 1));
    setErros({});
    setErroGeral(null);
  }

  function anterior() {
    setEtapaAtual((n) => Math.max(n - 1, 0));
    setErros({});
    setErroGeral(null);
  }

  async function salvar() {
    setErroGeral(null);
    const resultado = schema.safeParse(dados);

    if (!resultado.success) {
      const novosErros = extrairErros(resultado.error.issues);
      setErros(novosErros);

      for (let i = 0; i < etapas.length; i++) {
        if (etapas[i].campos.some((c) => novosErros[c])) {
          setEtapaAtual(i);
          break;
        }
      }
      setErroGeral('Verifique os campos destacados antes de salvar.');
      return;
    }

    // Roda validarEtapa de TODAS as etapas antes de salvar
    for (let i = 0; i < etapas.length; i++) {
      if (etapas[i].validarEtapa) {
        setValidando(true);
        try {
          const errosAsync = await etapas[i].validarEtapa!(dados);
          if (errosAsync && Object.keys(errosAsync).length > 0) {
            setErros(errosAsync);
            setEtapaAtual(i);
            setErroGeral('Verifique os campos destacados antes de salvar.');
            return;
          }
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : 'Erro ao validar';
          setErroGeral(msg);
          return;
        } finally {
          setValidando(false);
        }
      }
    }

    setSalvando(true);
    try {
      await onSalvar(resultado.data as Record<string, unknown>);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao salvar. Tente novamente.';
      setErroGeral(msg);
      setSalvando(false);
    }
  }

  if (!aberto) return null;

  const progresso = ((etapaAtual + 1) / total) * 100;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !ocupado) onFechar();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-text">
              {modo === 'criar' ? 'Novo' : 'Editar'} — {titulo}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-text-sec">
              Etapa {etapaAtual + 1} de {total} —{' '}
              <strong className="text-text">{etapa.titulo}</strong>
              {!etapa.obrigatoria && (
                <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                  opcional
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            disabled={ocupado}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text disabled:opacity-50"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>

        {/* Barra de progresso */}
        <div className="h-1 w-full bg-border">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${progresso}%` }}
          />
        </div>

        {/* Conteúdo */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {etapa.descricao && (
            <p className="mb-4 text-[12.5px] leading-relaxed text-text-sec">
              {etapa.descricao}
            </p>
          )}

          {erroGeral && (
            <div className="mb-4 rounded border border-d/40 bg-d/10 px-3 py-2 text-[12px] text-d">
              {erroGeral}
            </div>
          )}

          <div className="flex flex-col gap-4">
            {etapa.conteudo(dados, setCampo, erros)}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-border px-6 py-4">
          <button
            type="button"
            onClick={anterior}
            disabled={primeira || ocupado}
            className={cn(
              'flex items-center gap-1.5 rounded border border-border bg-card px-3 py-2 text-[12px] font-semibold text-text-sec transition',
              'hover:bg-hover hover:text-text',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            <ChevronLeft size={14} />
            Anterior
          </button>

          <div className="flex items-center gap-2">
            {!etapa.obrigatoria && !ultima && (
              <button
                type="button"
                onClick={() => proxima(true)}
                disabled={ocupado}
                className="flex items-center gap-1.5 rounded border border-border bg-subcard px-3 py-2 text-[12px] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
              >
                <SkipForward size={14} />
                Pular
              </button>
            )}

            {ultima ? (
              <button
                type="button"
                onClick={salvar}
                disabled={ocupado}
                className="flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={14} />
                {salvando ? 'Salvando...' : validando ? 'Validando...' : 'Salvar'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => proxima(false)}
                disabled={ocupado}
                className="flex items-center gap-1.5 rounded bg-accent px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
              >
                {validando ? 'Validando...' : 'Próximo'}
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}