import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Pencil,
  Trash2,
  FileText,
  Link as LinkIcon,
  Truck,
  Package,
  Calendar,
  Clock,
  User,
  ClipboardList,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Activity,
  Wrench,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  Info,
  Circle,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { CORES_CLASSE, LABELS_CLASSE } from '@/lib/classes-config';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import type { EventoResponse } from '../hooks/useEventosMutations';
import { cn } from '@/lib/utils';

type Props = {
  eventoId: number | null;
  aberto: boolean;
  onFechar: () => void;
  onEditar: (evento: EventoResponse) => void;
  onExcluir: (evento: EventoResponse) => void;
};

/* ============================================================
   HELPERS
   ============================================================ */

function formatarData(data: string | null): string {
  if (!data) return '—';
  const d = new Date(data + (data.length === 10 ? 'T12:00:00' : ''));
  if (isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function diasDesde(data: string | null): number | null {
  if (!data) return null;
  const d = new Date(data + (data.length === 10 ? 'T12:00:00' : ''));
  if (isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

function IconeTipoEvento({ tipo, size = 20 }: { tipo: string; size?: number }) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return <AlertTriangle size={size} />;
  if (t.includes('vistoria')) return <ClipboardList size={size} />;
  if (t.includes('manuten')) return <Wrench size={size} />;
  if (t.includes('moviment')) return <MapPin size={size} />;
  return <FileText size={size} />;
}

function paletaTipo(tipo: string): { cor: string; bg: string; texto: string } {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return { cor: '#B85450', bg: '#B8545015', texto: '#8B3A37' };
  if (t.includes('vistoria')) return { cor: '#4A9E72', bg: '#4A9E7215', texto: '#376F51' };
  if (t.includes('manuten')) return { cor: '#B89040', bg: '#B8904015', texto: '#8F6D2E' };
  if (t.includes('moviment')) return { cor: '#044BD9', bg: '#044BD915', texto: '#044BD9' };
  return { cor: '#8A94A6', bg: '#8A94A615', texto: '#5A6270' };
}

function BadgeStatus({ status }: { status: string | null }) {
  if (!status) return null;
  const s = status.toLowerCase();
  const paleta = s.includes('aberto')
    ? { bg: 'bg-c/15', text: 'text-[#8F6D2E]', ring: 'ring-c/30', icone: AlertTriangle }
    : s.includes('andamento')
      ? { bg: 'bg-accent/15', text: 'text-accent', ring: 'ring-accent/30', icone: Activity }
      : s.includes('resolv')
        ? { bg: 'bg-a/15', text: 'text-[#376F51]', ring: 'ring-a/30', icone: CheckCircle2 }
        : s.includes('cancel')
          ? { bg: 'bg-border', text: 'text-text-sec', ring: 'ring-border', icone: XCircle }
          : { bg: 'bg-border', text: 'text-text-sec', ring: 'ring-border', icone: Circle };

  const Icone = paleta.icone;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold ring-1',
        paleta.bg,
        paleta.text,
        paleta.ring,
      )}
    >
      <Icone size={11} />
      {status}
    </span>
  );
}

/* ============================================================
   COMPONENTE: TIMELINE DE STATUS
   ============================================================ */

function TimelineStatus({ status }: { status: string | null }) {
  const etapas = ['Aberto', 'Em andamento', 'Resolvido'];
  const s = (status ?? '').toLowerCase();
  const indiceAtual = s.includes('cancel') ? -1 : s.includes('resolv') ? 2 : s.includes('andamento') ? 1 : 0;

  if (s.includes('cancel')) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-d/20 bg-d/5 px-3 py-2">
        <XCircle size={14} className="text-d" />
        <span className="text-[0.6875rem] font-medium text-d">Evento cancelado</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {etapas.map((etapa, i) => {
        const ativo = i <= indiceAtual;
        const atual = i === indiceAtual;
        return (
          <div key={etapa} className="flex flex-1 items-center gap-1">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full transition-all',
                  ativo
                    ? 'bg-accent text-white'
                    : 'bg-subcard text-text-ter ring-1 ring-border',
                  atual && 'scale-110 ring-4 ring-accent/20',
                )}
              >
                {ativo ? (
                  <Check size={11} strokeWidth={3} />
                ) : (
                  <span className="text-[0.625rem] font-bold">{i + 1}</span>
                )}
              </div>
              <span
                className={cn(
                  'whitespace-nowrap text-[0.5625rem] font-medium',
                  atual ? 'text-accent' : 'text-text-ter',
                )}
              >
                {etapa}
              </span>
            </div>
            {i < etapas.length - 1 && (
              <div
                className={cn(
                  'h-0.5 flex-1 rounded-full',
                  i < indiceAtual ? 'bg-accent' : 'bg-border',
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENTE: BLOCO DE INFORMAÇÃO
   ============================================================ */

function BlocoInfo({
  icone: Icone,
  label,
  children,
  destaque,
}: {
  icone: typeof FileText;
  label: string;
  children: React.ReactNode;
  destaque?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-lg border bg-card p-3',
        destaque ? 'border-accent/25 bg-accent/[0.03]' : 'border-border-sub',
      )}
    >
      <div className="mb-1.5 flex items-center gap-1.5">
        <Icone size={11} className={destaque ? 'text-accent' : 'text-text-ter'} />
        <span className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function EventoDetalhesModal({
  eventoId,
  aberto,
  onFechar,
  onEditar,
  onExcluir,
}: Props) {
  const [codigoCopiado, setCodigoCopiado] = useState(false);

  const { data: evento, isLoading } = useQuery({
    queryKey: ['evento-detalhes', eventoId],
    queryFn: () => apiFetch<EventoResponse>(`/eventos/${eventoId}`),
    enabled: !!eventoId && aberto,
    staleTime: 15_000,
  });

  function copiarCodigo() {
    if (!evento?.codigo) return;
    navigator.clipboard.writeText(evento.codigo);
    setCodigoCopiado(true);
    toast.success(`Código ${evento.codigo} copiado`);
    setTimeout(() => setCodigoCopiado(false), 2000);
  }

  const dias = diasDesde(evento?.data_evento ?? null);
  const paleta = evento ? paletaTipo(evento.tipo) : null;

  return (
    <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-3xl">
      {/* ============================================================
          HEADER
         ============================================================ */}
      <div
        className="flex items-start justify-between border-b border-border px-5 py-4"
        style={{
          background: paleta
            ? `linear-gradient(135deg, ${paleta.bg}, transparent)`
            : undefined,
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: paleta?.bg ?? 'var(--color-subcard)',
              color: paleta?.cor ?? 'var(--color-text-sec)',
              border: `1.5px solid ${paleta?.cor ?? 'var(--color-border)'}40`,
            }}
          >
            {evento && IconeTipoEvento({ tipo: evento.tipo, size: 22 })}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-text">
                {evento?.tipo ?? 'Evento'}
              </h2>
              {evento?.codigo && (
                <button
                  type="button"
                  onClick={copiarCodigo}
                  className="group flex items-center gap-1 rounded bg-subcard px-1.5 py-0.5 font-mono text-[0.625rem] font-bold text-text-sec transition hover:bg-hover"
                  title="Copiar código"
                >
                  {evento.codigo}
                  {codigoCopiado ? (
                    <Check size={9} className="text-a" />
                  ) : (
                    <Copy size={9} className="opacity-0 group-hover:opacity-100" />
                  )}
                </button>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.6875rem] text-text-sec">
              <span className="flex items-center gap-1">
                <Calendar size={10} />
                {formatarData(evento?.data_evento ?? null)}
              </span>
              {dias !== null && dias >= 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[0.5625rem] font-bold',
                    dias > 180
                      ? 'bg-d/15 text-d'
                      : dias > 60
                        ? 'bg-c/15 text-[#8F6D2E]'
                        : 'bg-a/15 text-[#376F51]',
                  )}
                >
                  {dias === 0 ? 'hoje' : `há ${dias}d`}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => evento && onEditar(evento)}
            disabled={!evento}
            className="flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
          >
            <Pencil size={11} />
            Editar
          </button>
          <button
            type="button"
            onClick={() => evento && onExcluir(evento)}
            disabled={!evento}
            className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d disabled:opacity-50"
            title="Excluir evento"
          >
            <Trash2 size={12} />
          </button>
          <div className="mx-1 h-5 w-px bg-border" />
          <button
            type="button"
            onClick={onFechar}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-text-sec transition hover:bg-hover hover:text-text"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* ============================================================
          BODY
         ============================================================ */}
      <div className="flex-1 overflow-y-auto p-5">
        {isLoading || !evento ? (
          <div className="flex flex-col gap-3">
            <div className="h-20 animate-pulse rounded-lg bg-hover" />
            <div className="h-32 animate-pulse rounded-lg bg-hover" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Status + Timeline */}
            <div className="flex flex-col gap-3 rounded-xl border border-border-sub bg-card p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity size={12} className="text-text-ter" />
                  <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                    Situação
                  </span>
                </div>
                <BadgeStatus status={evento.status} />
              </div>
              <TimelineStatus status={evento.status} />
            </div>

            {/* Alvo */}
            <div className="flex flex-wrap gap-2">
              {evento.ativo_codigo && (
                <div className="flex flex-1 items-center gap-3 rounded-xl border border-accent/25 bg-accent/[0.04] p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                    <Truck size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                      Ativo (veículo)
                    </span>
                    <span className="block font-mono text-[0.875rem] font-bold text-text">
                      {evento.ativo_codigo}
                    </span>
                  </div>
                </div>
              )}

              {evento.sub_ativo_codigo && (
                <div className="flex flex-1 items-center gap-3 rounded-xl border border-[#04B2D9]/25 bg-[#04B2D9]/[0.04] p-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#04B2D9] text-white">
                    <Package size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                      Sub-ativo (item)
                    </span>
                    <span className="block font-mono text-[0.875rem] font-bold text-text">
                      {evento.sub_ativo_codigo}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Descrição destacada */}
            <BlocoInfo icone={FileText} label="Descrição do evento" destaque>
              <p className="whitespace-pre-wrap text-[0.8125rem] leading-relaxed text-text">
                {evento.descricao}
              </p>
            </BlocoInfo>

            {/* Grid 2 colunas: detalhes técnicos */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {evento.diagnostico && (
                <BlocoInfo icone={ClipboardList} label="Diagnóstico técnico">
                  <p className="whitespace-pre-wrap text-[0.75rem] leading-relaxed text-text">
                    {evento.diagnostico}
                  </p>
                </BlocoInfo>
              )}

              {evento.recomendacao && (
                <BlocoInfo icone={Wrench} label="Recomendação">
                  <p className="whitespace-pre-wrap text-[0.75rem] leading-relaxed text-text">
                    {evento.recomendacao}
                  </p>
                </BlocoInfo>
              )}

              {evento.classe_momento && (
                <BlocoInfo icone={AlertTriangle} label="Classe no momento">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-bold"
                    style={{
                      backgroundColor: `${CORES_CLASSE[evento.classe_momento]}20`,
                      color:
                        evento.classe_momento === 'A' ||
                        evento.classe_momento === 'B' ||
                        evento.classe_momento === 'C'
                          ? '#376F51'
                          : CORES_CLASSE[evento.classe_momento],
                      border: `1px solid ${CORES_CLASSE[evento.classe_momento]}50`,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: CORES_CLASSE[evento.classe_momento] }}
                    />
                    Classe {LABELS_CLASSE[evento.classe_momento]}
                  </span>
                </BlocoInfo>
              )}

              {evento.prazo && (
                <BlocoInfo icone={Clock} label="Prazo">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[0.75rem] font-semibold text-text">
                      {formatarData(evento.prazo)}
                    </span>
                    {(() => {
                      const d = diasDesde(evento.prazo);
                      if (d === null) return null;
                      const atrasado = d > 0;
                      return (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-0.5 text-[0.5625rem] font-bold',
                            atrasado ? 'bg-d/15 text-d' : 'bg-a/15 text-[#376F51]',
                          )}
                        >
                          {atrasado ? `atrasado ${d}d` : `faltam ${Math.abs(d)}d`}
                        </span>
                      );
                    })()}
                  </div>
                </BlocoInfo>
              )}

              {evento.responsavel && (
                <BlocoInfo icone={User} label="Responsável">
                  <span className="text-[0.75rem] font-medium text-text">
                    {evento.responsavel}
                  </span>
                </BlocoInfo>
              )}

              {evento.validado_por && (
                <BlocoInfo icone={CheckCircle2} label="Validado por">
                  <span className="text-[0.75rem] font-medium text-text">
                    {evento.validado_por}
                  </span>
                </BlocoInfo>
              )}
            </div>

            {/* Evidência */}
            {evento.evidencia_link && (
              <a
                href={evento.evidencia_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-accent/25 bg-accent/[0.04] p-3 transition hover:bg-accent/[0.08]"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-white">
                  <LinkIcon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                    Evidência
                  </span>
                  <span className="block truncate text-[0.75rem] font-medium text-text">
                    {evento.evidencia_link}
                  </span>
                </div>
                <ExternalLink size={14} className="shrink-0 text-accent" />
              </a>
            )}

            {/* Observações */}
            {evento.observacoes && (
              <BlocoInfo icone={Info} label="Observações adicionais">
                <p className="whitespace-pre-wrap text-[0.75rem] leading-relaxed text-text">
                  {evento.observacoes}
                </p>
              </BlocoInfo>
            )}
          </div>
        )}
      </div>

      {/* ============================================================
          FOOTER
         ============================================================ */}
      {!isLoading && evento && (
        <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[0.625rem] text-text-ter">
          <span className="flex items-center gap-3">
            <span>
              ID: <strong className="text-text-sec">{evento.id}</strong>
            </span>
            <span>
              Criado em{' '}
              <strong className="text-text-sec">
                {formatarData(evento.criado_em)}
              </strong>
            </span>
          </span>
          <span className="flex items-center gap-1">
            <AlertTriangle size={9} />
            Registrado no sistema
          </span>
        </div>
      )}
    </AnimatedModal>
  );
}