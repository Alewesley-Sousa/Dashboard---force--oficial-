import { useCallback, useRef, useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  X,
  CheckCircle2,
  AlertTriangle,
  File,
  Sparkles,
  Shield,
  Cloud,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatarTamanho } from '../hooks/useImportar';

type Props = {
  arquivo: File | null;
  onChange: (arquivo: File | null) => void;
  disabled?: boolean;
  /** Mostra barra de progresso (0-100). Se null, sem progresso. */
  progresso?: number | null;
};

/* ============================================================
   CONSTANTES
   ============================================================ */

const EXTENSOES_VALIDAS = ['.xlsx', '.xls', '.csv'];
const TAMANHO_MAX = 20 * 1024 * 1024;

/* ============================================================
   HELPERS
   ============================================================ */

function tipoDoArquivo(nome: string): {
  ext: string;
  label: string;
  cor: string;
  bgCor: string;
  icone: typeof FileSpreadsheet;
} {
  const ext = (nome.split('.').pop() ?? '').toLowerCase();
  switch (ext) {
    case 'xlsx':
      return {
        ext: 'xlsx',
        label: 'Excel',
        cor: 'text-[#217346]',
        bgCor: 'bg-[#217346]/12',
        icone: FileSpreadsheet,
      };
    case 'xls':
      return {
        ext: 'xls',
        label: 'Excel (legado)',
        cor: 'text-[#185c37]',
        bgCor: 'bg-[#185c37]/12',
        icone: FileSpreadsheet,
      };
    case 'csv':
      return {
        ext: 'csv',
        label: 'CSV',
        cor: 'text-text-sec',
        bgCor: 'bg-subcard',
        icone: FileText,
      };
    default:
      return {
        ext: ext || '?',
        label: 'Desconhecido',
        cor: 'text-text-sec',
        bgCor: 'bg-subcard',
        icone: File,
      };
  }
}

/* ============================================================
   SUBCOMPONENTE: CANTOS ANIMADOS (efeito "arrastando")
   ============================================================ */

function CantosAnimados() {
  return (
    <>
      <span
        className="absolute left-2 top-2 h-4 w-4 rounded-tl-md border-l-2 border-t-2 border-accent"
        style={{ animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite' }}
      />
      <span
        className="absolute right-2 top-2 h-4 w-4 rounded-tr-md border-r-2 border-t-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.15s',
        }}
      />
      <span
        className="absolute bottom-2 left-2 h-4 w-4 rounded-bl-md border-b-2 border-l-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.3s',
        }}
      />
      <span
        className="absolute bottom-2 right-2 h-4 w-4 rounded-br-md border-b-2 border-r-2 border-accent"
        style={{
          animation: 'dropzone-corner-pulse 1.2s ease-in-out infinite 0.45s',
        }}
      />
    </>
  );
}

/* ============================================================
   SUBCOMPONENTE: ANEL DE PROGRESSO
   ============================================================ */

function AnelProgresso({ valor }: { valor: number }) {
  const raio = 26;
  const circunferencia = 2 * Math.PI * raio;
  const offset = circunferencia - (valor / 100) * circunferencia;

  return (
    <div className="relative flex h-16 w-16 items-center justify-center">
      <svg
        width={64}
        height={64}
        viewBox="0 0 64 64"
        className="-rotate-90"
      >
        <circle
          cx={32}
          cy={32}
          r={raio}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={4}
        />
        <circle
          cx={32}
          cy={32}
          r={raio}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.3s ease' }}
        />
      </svg>
      <span className="absolute text-[0.6875rem] font-bold text-accent">
        {Math.round(valor)}%
      </span>
    </div>
  );
}

/* ============================================================
   SUBCOMPONENTE: CARD DE FORMATO SUPORTADO
   ============================================================ */

function CardFormato({
  ext,
  label,
  cor,
  bgCor,
  icone: Icone,
}: {
  ext: string;
  label: string;
  cor: string;
  bgCor: string;
  icone: typeof FileSpreadsheet;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-border-sub bg-subcard px-2 py-1.5 transition hover:border-accent/30 hover:bg-accent/[0.02]">
      <div
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded',
          bgCor,
          cor,
        )}
      >
        <Icone size={12} />
      </div>
      <div className="flex flex-col">
        <span className="font-mono text-[0.625rem] font-bold uppercase text-text">
          .{ext}
        </span>
        <span className="text-[0.53125rem] text-text-ter">{label}</span>
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function DropZone({ arquivo, onChange, disabled, progresso }: Props) {
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [hoverRemover, setHoverRemover] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const temProgresso = progresso !== null && progresso !== undefined;

  const validar = useCallback((f: File): string | null => {
    const nome = f.name.toLowerCase();
    const ext = '.' + nome.split('.').pop();
    if (!EXTENSOES_VALIDAS.includes(ext)) {
      return `Formato não suportado. Use: ${EXTENSOES_VALIDAS.join(', ')}`;
    }
    if (f.size > TAMANHO_MAX) {
      return `Arquivo muito grande (${formatarTamanho(f.size)}). Máximo: 20 MB`;
    }
    return null;
  }, []);

  function aceitar(f: File) {
    const err = validar(f);
    if (err) {
      setErro(err);
      // Shake animation
      setTimeout(() => setErro(null), 3000);
      return;
    }
    setErro(null);
    onChange(f);
  }

  function onDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);
    if (disabled) return;
    const f = e.dataTransfer.files?.[0];
    if (f) aceitar(f);
  }

  function onDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setArrastando(true);
  }

  function onDragLeave(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setArrastando(false);
  }

  function abrirSeletor() {
    if (!disabled) inputRef.current?.click();
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) aceitar(f);
    e.target.value = '';
  }

  function limpar() {
    onChange(null);
    setErro(null);
  }

  /* ============================================================
     RENDER: COM ARQUIVO SELECIONADO
     ============================================================ */

  if (arquivo) {
    const tipo = tipoDoArquivo(arquivo.name);
    const Icone = tipo.icone;

    return (
      <div className="flex flex-col gap-2">
        <div
          className={cn(
            'group relative overflow-hidden rounded-xl border-2 border-a/40 bg-gradient-to-r from-a/[0.06] to-transparent p-4 transition-all',
            temProgresso && 'border-accent/40 from-accent/[0.06]',
          )}
          style={{ animation: 'dropzone-success-in 300ms ease-out' }}
        >
          {/* Linha decorativa no topo */}
          <div
            className={cn(
              'absolute left-0 top-0 h-1 w-full transition-all',
              temProgresso
                ? 'bg-gradient-to-r from-accent to-accent/40'
                : 'bg-gradient-to-r from-a to-a/40',
            )}
          />

          <div className="flex items-start gap-3">
            {/* Ícone grande */}
            <div
              className={cn(
                'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-transform',
                temProgresso ? 'bg-accent/15' : 'bg-a/15',
                !temProgresso && 'group-hover:scale-105',
              )}
            >
              {temProgresso ? (
                <AnelProgresso valor={progresso ?? 0} />
              ) : (
                <Icone size={24} className={tipo.cor} />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {!temProgresso && (
                  <CheckCircle2 size={14} className="shrink-0 text-a" />
                )}
                <span className="truncate text-[0.8125rem] font-semibold text-text">
                  {arquivo.name}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.65625rem] text-text-ter">
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 font-mono text-[0.59375rem] font-bold uppercase',
                    tipo.bgCor,
                    tipo.cor,
                  )}
                >
                  {tipo.ext}
                </span>
                <span>{tipo.label}</span>
                <span className="text-text-ter">·</span>
                <span>{formatarTamanho(arquivo.size)}</span>
              </div>

              {temProgresso && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[0.625rem] font-semibold text-accent">
                    Enviando...
                  </span>
                  <span className="text-[0.625rem] text-text-ter">
                    {Math.round(progresso ?? 0)}%
                  </span>
                </div>
              )}
            </div>

            {/* Botão remover */}
            {!temProgresso && (
              <button
                type="button"
                onClick={limpar}
                onMouseEnter={() => setHoverRemover(true)}
                onMouseLeave={() => setHoverRemover(false)}
                disabled={disabled}
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded transition-all',
                  hoverRemover
                    ? 'bg-d/15 text-d scale-110'
                    : 'text-text-sec hover:bg-d/15 hover:text-d',
                  disabled && 'cursor-not-allowed opacity-50',
                )}
                title="Remover arquivo"
                aria-label="Remover arquivo"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Barra de progresso (se houver) */}
          {temProgresso && (
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-border">
              <div
                className="h-full rounded-full bg-accent transition-all duration-300"
                style={{ width: `${progresso ?? 0}%` }}
              />
            </div>
          )}

          {/* Glow decorativo no canto */}
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-a/[0.08] blur-2xl" />
        </div>

        {/* Dica de troca */}
        {!temProgresso && (
          <p className="text-center text-[0.625rem] text-text-ter">
            Clique no <strong className="text-text-sec">X</strong> para remover e
            enviar outro arquivo
          </p>
        )}
      </div>
    );
  }

  /* ============================================================
     RENDER: VAZIO / ARRASTANDO
     ============================================================ */

  return (
    <div>
      <div
        onClick={abrirSeletor}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        className={cn(
          'group relative flex cursor-pointer flex-col items-center gap-4 overflow-hidden rounded-xl border-2 border-dashed p-6 text-center transition-all duration-200',
          arrastando
            ? 'scale-[1.01] border-accent bg-accent/[0.06] shadow-[0_0_0_4px_rgba(4,75,217,0.08),0_8px_24px_rgba(4,75,217,0.15)]'
            : 'border-border bg-subcard hover:border-accent/50 hover:bg-accent/[0.02]',
          disabled && 'cursor-not-allowed opacity-60',
          erro && 'border-d/60 bg-d/[0.03]',
        )}
        style={
          erro
            ? { animation: 'dropzone-shake 400ms ease-in-out' }
            : arrastando
              ? { animation: 'dropzone-pulse-bg 1.5s ease-in-out infinite' }
              : undefined
        }
      >
        {/* Cantos animados quando arrastando */}
        {arrastando && <CantosAnimados />}

        {/* Ícone central */}
        <div
          className={cn(
            'relative flex h-16 w-16 items-center justify-center rounded-full transition-all duration-300',
            arrastando
              ? 'scale-110 bg-accent text-white shadow-[0_8px_24px_rgba(4,75,217,0.35)]'
              : 'bg-accent/10 text-accent group-hover:scale-105 group-hover:bg-accent/15',
          )}
        >
          {arrastando ? (
            <Cloud
              size={30}
              style={{ animation: 'dropzone-bounce 0.8s ease-in-out infinite' }}
            />
          ) : (
            <Upload size={28} />
          )}

          {/* Anel de pulso (só hover) */}
          {!arrastando && (
            <span className="pointer-events-none absolute inset-0 rounded-full bg-accent/20 opacity-0 transition-opacity group-hover:opacity-100 group-hover:animate-ping" />
          )}
        </div>

        {/* Texto */}
        <div className="flex flex-col gap-1">
          <p className="text-[0.875rem] font-bold text-text">
            {arrastando
              ? 'Solte o arquivo aqui'
              : 'Arraste o arquivo ou clique para selecionar'}
          </p>
          <p className="text-[0.6875rem] leading-snug text-text-ter">
            {arrastando
              ? 'O upload começa automaticamente'
              : 'Formatos suportados: planilhas Excel e CSV'}
          </p>
        </div>

        {/* Cards de formatos */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <CardFormato
            ext="xlsx"
            label="Excel"
            cor="text-[#217346]"
            bgCor="bg-[#217346]/12"
            icone={FileSpreadsheet}
          />
          <CardFormato
            ext="xls"
            label="Legado"
            cor="text-[#185c37]"
            bgCor="bg-[#185c37]/12"
            icone={FileSpreadsheet}
          />
          <CardFormato
            ext="csv"
            label="Texto"
            cor="text-text-sec"
            bgCor="bg-border"
            icone={FileText}
          />
        </div>

        {/* Rodapé de segurança */}
        <div className="flex items-center gap-3 text-[0.59375rem] text-text-ter">
          <span className="flex items-center gap-1">
            <Shield size={9} className="text-a" />
            Máx. 20 MB
          </span>
          <span className="h-2 w-px bg-border" />
          <span className="flex items-center gap-1">
            <Sparkles size={9} className="text-accent" />
            Importação transacional
          </span>
        </div>

        {/* Hint extra */}
        {!arrastando && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-card/80 px-1.5 py-0.5 text-[0.53125rem] text-text-ter backdrop-blur-sm">
            <span className="h-1 w-1 rounded-full bg-accent" />
            Clique, arraste ou use o explorador
          </div>
        )}

        {/* Background decorativo (grid sutil) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              'linear-gradient(var(--color-text) 1px, transparent 1px), linear-gradient(90deg, var(--color-text) 1px, transparent 1px)',
            backgroundSize: '16px 16px',
          }}
        />

        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={onFileChange}
          disabled={disabled}
        />
      </div>

      {/* Estado de erro */}
      {erro && (
        <div
          className="mt-2 flex items-start gap-1.5 rounded-lg border border-d/30 bg-d/[0.04] px-3 py-2 text-[0.71875rem] text-d"
          style={{ animation: 'dropzone-fade-in 200ms ease-out' }}
        >
          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Keyframes (injetados uma vez) */}
      <style>{`
        @keyframes dropzone-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }

        @keyframes dropzone-pulse-bg {
          0%, 100% { background-color: rgba(4, 75, 217, 0.04); }
          50% { background-color: rgba(4, 75, 217, 0.08); }
        }

        @keyframes dropzone-bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        @keyframes dropzone-corner-pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.9); }
          50% { opacity: 1; transform: scale(1); }
        }

        @keyframes dropzone-success-in {
          0% { opacity: 0; transform: scale(0.96) translateY(4px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }

        @keyframes dropzone-fade-in {
          0% { opacity: 0; transform: translateY(-2px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}