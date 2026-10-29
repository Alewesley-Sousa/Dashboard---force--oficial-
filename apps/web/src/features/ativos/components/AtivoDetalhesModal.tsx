import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Truck,
  Building2,
  Hash,
  Calendar,
  User,
  CheckCircle2,
  XCircle,
  FileText,
  ClipboardList,
  Pencil,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  AlertTriangle,
  Info,
  Sparkles,
  Package,
  CircleDot,
  ChevronRight,
  MapPin,
  Clock,
  TrendingUp,
  ListChecks,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { SubAtivosDoAtivoDrawer } from './SubAtivosDoAtivoDrawer';
import { EsquemaPneus } from './EsquemaPneus';
import { cn } from '@/lib/utils';

/* ============================================================
   TIPOS
   ============================================================ */

type Ativo = {
  id: number;
  codigo: string;
  placa: string | null;
  contrato: string | null;
  chassi: string | null;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  titular: string | null;
  status: string | null;
  tipo_posse: 'proprio' | 'terceirizado' | null;
  classe: Classe;
  classe_calculada: Classe | null;
  pendencias_abertas: string | null;
  link_checklist: string | null;
  disponivel: boolean;
  excluido_em: string | null;
  subAtivos?: Array<{ id: number; codigo: string; classe: Classe }>;
};

type Evento = {
  id: number;
  codigo: string | null;
  data_evento: string;
  tipo: string;
  descricao: string;
  status: string | null;
  classe_momento: string | null;
};

type RespostaEventos = { items: Evento[]; total: number };
type RespostaSimples = { total: number };
type Aba = 'visao-geral' | 'sub-ativos' | 'pneus';

type Props = {
  ativoCodigo: string | null;
  aberto: boolean;
  onFechar: () => void;
  onEditar: (codigo: string) => void;
  onExcluir: (codigo: string) => void;
};

/* ============================================================
   HELPERS
   ============================================================ */

function formatarData(data: string | null): string {
  if (!data) return '—';
  const d = new Date(data);
  if (isNaN(d.getTime())) return data;
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function diasDesde(data: string | null): number | null {
  if (!data) return null;
  const d = new Date(data);
  if (isNaN(d.getTime())) return null;
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
}

function IconeEvento({ tipo }: { tipo: string }) {
  const t = tipo.toLowerCase();
  if (t.includes('avaria')) return AlertTriangle;
  if (t.includes('vistoria')) return ClipboardList;
  if (t.includes('manuten')) return Activity;
  if (t.includes('moviment')) return MapPin;
  return FileText;
}

/* ============================================================
   BADGES
   ============================================================ */

function BadgeClasse({ classe, size = 'md' }: { classe: Classe; size?: 'sm' | 'md' }) {
  const cor = CORES_CLASSE[classe];
  const textoEscuro = classe === 'A' || classe === 'B' || classe === 'C';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-bold',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
      )}
      style={{
        backgroundColor: `${cor}20`,
        color: textoEscuro ? '#376F51' : cor,
        border: `1px solid ${cor}50`,
      }}
    >
      <span
        className={size === 'sm' ? 'h-1.5 w-1.5 rounded-full' : 'h-2 w-2 rounded-full'}
        style={{ backgroundColor: cor }}
      />
      Classe {LABELS_CLASSE[classe]}
    </span>
  );
}

function BadgeDisponibilidade({ disponivel }: { disponivel: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold',
        disponivel
          ? 'bg-a/12 text-[#4A9E72] ring-1 ring-a/25'
          : 'bg-d/12 text-[#B85450] ring-1 ring-d/25',
      )}
    >
      {disponivel ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
      {disponivel ? 'Disponível' : 'Indisponível'}
    </span>
  );
}

/* ============================================================
   STAT CARD — valor aceita unknown (null incluso)
   ============================================================ */

function StatCard({
  icone: Icone,
  label,
  valor,
  cor = 'neutro',
  onClick,
}: {
  icone: typeof Truck;
  label: string;
  valor: unknown;
  cor?: 'neutro' | 'bom' | 'ruim' | 'alerta' | 'info';
  onClick?: () => void;
}) {
  const paleta = {
    neutro: { bg: 'bg-subcard', border: 'border-border-sub', text: 'text-text', icone: 'text-text-sec' },
    bom: { bg: 'bg-a/8', border: 'border-a/30', text: 'text-[#4A9E72]', icone: 'text-[#4A9E72]' },
    ruim: { bg: 'bg-d/8', border: 'border-d/30', text: 'text-[#B85450]', icone: 'text-[#B85450]' },
    alerta: { bg: 'bg-c/8', border: 'border-c/30', text: 'text-[#B89040]', icone: 'text-[#B89040]' },
    info: { bg: 'bg-accent/8', border: 'border-accent/30', text: 'text-accent', icone: 'text-accent' },
  }[cor];

  const valorExibido =
    valor === null || valor === undefined || valor === '' ? '—' : String(valor);

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex items-center gap-2.5 rounded-lg border p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md',
          paleta.bg,
          paleta.border,
        )}
      >
        <Icone size={18} className={cn('shrink-0', paleta.icone)} />
        <div className="flex min-w-0 flex-col">
          <span className={cn('text-lg font-bold leading-none', paleta.text)}>
            {valorExibido}
          </span>
          <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.05em] text-text-ter">
            {label}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2.5 rounded-lg border p-3 text-left',
        paleta.bg,
        paleta.border,
      )}
    >
      <Icone size={18} className={cn('shrink-0', paleta.icone)} />
      <div className="flex min-w-0 flex-col">
        <span className={cn('text-lg font-bold leading-none', paleta.text)}>
          {valorExibido}
        </span>
        <span className="truncate text-[9.5px] font-medium uppercase tracking-[0.05em] text-text-ter">
          {label}
        </span>
      </div>
    </div>
  );
}

/* ============================================================
   LINHA INFO — valor aceita unknown (null incluso)
   ============================================================ */

function LinhaInfo({
  icone: Icone,
  label,
  valor,
  copiavel,
  link,
}: {
  icone: typeof Truck;
  label: string;
  valor: unknown;
  copiavel?: boolean;
  link?: string;
}) {
  const [copiado, setCopiado] = useState(false);

  const valorStr =
    valor === null || valor === undefined || valor === ''
      ? '—'
      : String(valor);

  function copiar() {
    if (valor === null || valor === undefined || valor === '') return;
    navigator.clipboard.writeText(String(valor));
    setCopiado(true);
    toast.success(`${label} copiado`);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="flex items-start gap-2 border-b border-border-sub py-2 last:border-b-0">
      <Icone size={12} className="mt-0.5 shrink-0 text-text-ter" />
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-[9px] font-bold uppercase tracking-[0.06em] text-text-ter">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {link ? (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[12px] text-accent hover:underline"
            >
              {valorStr}
              <ExternalLink size={10} />
            </a>
          ) : (
            <span className="break-words text-[12px] text-text">{valorStr}</span>
          )}
          {copiavel && valorStr !== '—' && (
            <button
              type="button"
              onClick={copiar}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-text-ter opacity-0 transition hover:bg-hover hover:text-text group-hover:opacity-100"
              title={`Copiar ${label.toLowerCase()}`}
            >
              {copiado ? <Check size={10} className="text-a" /> : <Copy size={10} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   BLOCO
   ============================================================ */

function Bloco({
  titulo,
  icone: Icone,
  children,
  acao,
}: {
  titulo: string;
  icone: typeof Truck;
  children: React.ReactNode;
  acao?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border-sub bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em] text-text-ter">
          <Icone size={10} />
          {titulo}
        </h3>
        {acao}
      </div>
      {children}
    </div>
  );
}

/* ============================================================
   ITEM EVENTO
   ============================================================ */

function ItemEvento({ evento }: { evento: Evento }) {
  const Icone = IconeEvento({ tipo: evento.tipo });
  const dias = diasDesde(evento.data_evento);

  return (
    <div className="flex items-start gap-2 border-b border-border-sub py-2 last:border-b-0">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subcard">
        <Icone size={11} className="text-text-sec" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] font-semibold text-text">{evento.tipo}</span>
          <span className="shrink-0 text-[9px] text-text-ter">
            {formatarData(evento.data_evento)}
            {dias !== null && dias > 0 && ` · ${dias}d`}
          </span>
        </div>
        <span className="line-clamp-2 text-[10.5px] text-text-sec">{evento.descricao}</span>
      </div>
    </div>
  );
}

/* ============================================================
   TICKET INTERNO
   ============================================================ */

function TicketInterno({
  icone: Icone,
  titulo,
  subtitulo,
  contagem,
  onClick,
  cor,
  carregando,
}: {
  icone: typeof ListChecks;
  titulo: string;
  subtitulo: string;
  contagem: number | null;
  onClick: () => void;
  cor: 'azul' | 'ciano';
  carregando: boolean;
}) {
  const paleta = {
    azul: {
      iconeBg: 'bg-accent/12',
      iconeCor: 'text-accent',
      badgeBg: 'bg-accent/15',
      badgeCor: 'text-accent',
      borda: 'border-accent/25 hover:border-accent',
      barra: 'bg-accent',
    },
    ciano: {
      iconeBg: 'bg-[#04B2D9]/12',
      iconeCor: 'text-[#04B2D9]',
      badgeBg: 'bg-[#04B2D9]/15',
      badgeCor: 'text-[#04B2D9]',
      borda: 'border-[#04B2D9]/25 hover:border-[#04B2D9]',
      barra: 'bg-[#04B2D9]',
    },
  }[cor];

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex w-full items-center gap-2.5 overflow-hidden rounded-lg border bg-card px-3 py-2.5 text-left',
        'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md',
        paleta.borda,
      )}
    >
      <span
        className={cn(
          'absolute left-0 top-0 h-full w-0.5 opacity-50 transition-opacity group-hover:opacity-100',
          paleta.barra,
        )}
      />
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-transform group-hover:scale-110',
          paleta.iconeBg,
          paleta.iconeCor,
        )}
      >
        <Icone size={16} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[12px] font-semibold text-text">{titulo}</span>
          {carregando ? (
            <span className="h-3 w-6 shrink-0 animate-pulse rounded-full bg-hover" />
          ) : contagem !== null ? (
            <span
              className={cn(
                'shrink-0 rounded-full px-1.5 text-[9px] font-bold',
                paleta.badgeBg,
                paleta.badgeCor,
              )}
            >
              {contagem}
            </span>
          ) : null}
        </span>
        <span className="truncate text-[10px] text-text-ter">{subtitulo}</span>
      </span>
      <ChevronRight
        size={12}
        className={cn('shrink-0 transition-all group-hover:translate-x-0.5', paleta.iconeCor)}
      />
    </button>
  );
}

/* ============================================================
   SKELETON
   ============================================================ */

function SkeletonDetalhes() {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-hover" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="h-48 animate-pulse rounded-lg bg-hover" />
        <div className="h-48 animate-pulse rounded-lg bg-hover" />
      </div>
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function AtivoDetalhesModal({
  ativoCodigo,
  aberto,
  onFechar,
  onEditar,
  onExcluir,
}: Props) {
  const [abaAtiva, setAbaAtiva] = useState<Aba>('visao-geral');
  const [subAberto, setSubAberto] = useState(false);
  const [pneusAberto, setPneusAberto] = useState(false);
  const [codigoCopiado, setCodigoCopiado] = useState(false);


  const { data: ativo, isLoading } = useQuery({
    queryKey: ['ativo-detalhes', ativoCodigo],
    queryFn: () => apiFetch<Ativo>(`/ativos/${ativoCodigo}`),
    enabled: !!ativoCodigo && aberto,
    staleTime: 15_000,
  });

  const { data: eventos } = useQuery({
    queryKey: ['ativo-eventos', ativoCodigo],
    queryFn: () =>
      apiFetch<RespostaEventos>('/eventos', {
        query: { ativo: ativoCodigo ?? undefined, pageSize: 5 },
      }),
    enabled: !!ativoCodigo && aberto,
    staleTime: 15_000,
  });

  const { data: subAtivosData, isLoading: carregandoSubs } = useQuery({
    queryKey: ['contagem-sub-ativos', ativoCodigo],
    queryFn: () =>
      apiFetch<RespostaSimples>('/sub-ativos', {
        query: { ativo: ativoCodigo ?? undefined, page: 1, pageSize: 1 },
      }),
    enabled: !!ativoCodigo && aberto,
    staleTime: 30_000,
  });

  const { data: pneusData, isLoading: carregandoPneus } = useQuery({
    queryKey: ['contagem-pneus', ativoCodigo],
    queryFn: () =>
      apiFetch<RespostaSimples>('/pneus', {
        query: { ativo: ativoCodigo ?? undefined, pageSize: 1 },
      }),
    enabled: !!ativoCodigo && aberto,
    staleTime: 30_000,
  });

  function copiarCodigo() {
    if (!ativo?.codigo) return;
    navigator.clipboard.writeText(ativo.codigo);
    setCodigoCopiado(true);
    toast.success(`Código ${ativo.codigo} copiado`);
    setTimeout(() => setCodigoCopiado(false), 2000);
  }

  const totalSubAtivos = subAtivosData?.total ?? 0;
  const totalPneus = pneusData?.total ?? 0;
  const temEventos = (eventos?.items ?? []).length > 0;

  return (
    <>
      <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-4xl">
        {/* HEADER */}
        <div className="flex items-start justify-between border-b border-border bg-gradient-to-r from-accent/5 to-transparent px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
              <Truck size={20} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copiarCodigo}
                  className="group flex items-center gap-1.5 font-mono text-base font-bold text-text hover:text-accent"
                  title="Copiar código"
                >
                  {ativo?.codigo ?? '...'}
                  {codigoCopiado ? (
                    <Check size={12} className="text-a" />
                  ) : (
                    <Copy size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  )}
                </button>

                {ativo && (
                  <>
                    <BadgeClasse classe={ativo.classe} size="sm" />
                    <BadgeDisponibilidade disponivel={ativo.disponivel} />
                  </>
                )}
              </div>

              <p className="mt-1 text-[11.5px] text-text-sec">
                {ativo?.placa ?? '—'}
                {ativo?.tipo && ` · ${ativo.tipo}`}
                {ativo?.contrato && ` · ${ativo.contrato}`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => ativo && onEditar(ativo.codigo)}
              disabled={!ativo}
              className="flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1.5 text-[11px] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
            >
              <Pencil size={11} />
              Editar
            </button>
            <button
              type="button"
              onClick={() => ativo && onExcluir(ativo.codigo)}
              disabled={!ativo}
              className="flex h-7 w-7 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d disabled:opacity-50"
              title="Excluir ativo"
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

        {/* STATS */}
        {!isLoading && ativo && (
          <div className="grid grid-cols-2 gap-2 border-b border-border bg-card px-5 py-3 sm:grid-cols-4">
            <StatCard
              icone={ListChecks}
              label="Sub-ativos"
              valor={totalSubAtivos}
              cor="info"
              onClick={() => setAbaAtiva('sub-ativos')}
            />
            <StatCard
              icone={CircleDot}
              label="Pneus"
              valor={totalPneus}
              cor="info"
              onClick={() => setAbaAtiva('pneus')}
            />
            <StatCard
              icone={Activity}
              label="Eventos abertos"
              valor={eventos?.total ?? 0}
              cor={(eventos?.total ?? 0) > 0 ? 'alerta' : 'bom'}
            />
            <StatCard
              icone={ativo.disponivel ? CheckCircle2 : XCircle}
              label={ativo.disponivel ? 'Disponível' : 'Indisponível'}
              valor={ativo.disponivel ? 'Sim' : 'Não'}
              cor={ativo.disponivel ? 'bom' : 'ruim'}
            />
          </div>
        )}

        {/* ABAS */}
        <div className="flex items-center gap-1 border-b border-border bg-card px-5 pt-2">
          {(
            [
              { id: 'visao-geral' as const, label: 'Visão geral', icone: Info },
              { id: 'sub-ativos' as const, label: 'Sub-ativos', icone: ListChecks },
              { id: 'pneus' as const, label: 'Pneus', icone: CircleDot },
            ] satisfies Array<{ id: Aba; label: string; icone: typeof Info }>
          ).map((aba) => {
            const ativa = abaAtiva === aba.id;
            return (
              <button
                key={aba.id}
                type="button"
                onClick={() => setAbaAtiva(aba.id)}
                className={cn(
                  'relative flex items-center gap-1.5 rounded-t-md px-3 py-2 text-[11.5px] font-semibold transition',
                  ativa
                    ? 'text-accent'
                    : 'text-text-sec hover:bg-hover hover:text-text',
                )}
              >
                <aba.icone size={12} />
                {aba.label}
                {ativa && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />
                )}
              </button>
            );
          })}
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto p-5">
          {isLoading || !ativo ? (
            <SkeletonDetalhes />
          ) : (
            <>
              {abaAtiva === 'visao-geral' && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Bloco titulo="Identificação" icone={Hash}>
                    <div className="group">
                      <LinhaInfo icone={Truck} label="Código" valor={ativo.codigo} copiavel />
                      <LinhaInfo icone={Truck} label="Placa" valor={ativo.placa} />
                      <LinhaInfo icone={Building2} label="Contrato" valor={ativo.contrato} />
                      <LinhaInfo
                        icone={Building2}
                        label="Tipo de posse"
                        valor={
                          ativo.tipo_posse === 'proprio'
                            ? 'Próprio (VP)'
                            : ativo.tipo_posse === 'terceirizado'
                              ? 'Terceirizado (VT)'
                              : null
                        }
                      />
                      <LinhaInfo icone={FileText} label="Chassi" valor={ativo.chassi} />
                    </div>
                  </Bloco>

                  <Bloco titulo="Técnico" icone={Truck}>
                    <LinhaInfo icone={Truck} label="Tipo" valor={ativo.tipo} />
                    <LinhaInfo icone={Truck} label="Marca" valor={ativo.marca} />
                    <LinhaInfo icone={Truck} label="Modelo" valor={ativo.modelo} />
                    <LinhaInfo icone={Calendar} label="Ano" valor={ativo.ano} />
                    <LinhaInfo icone={User} label="Titular" valor={ativo.titular} />
                  </Bloco>

                  <Bloco titulo="Operacional" icone={ClipboardList}>
                    <LinhaInfo
                      icone={FileText}
                      label="Status patrimonial"
                      valor={ativo.status}
                    />
                    <LinhaInfo
                      icone={ClipboardList}
                      label="Pendências abertas"
                      valor={ativo.pendencias_abertas}
                    />
                    {ativo.link_checklist && (
                      <LinhaInfo
                        icone={ExternalLink}
                        label="Checklist externo"
                        valor="Abrir checklist"
                        link={ativo.link_checklist}
                      />
                    )}
                  </Bloco>

                  <Bloco titulo="Saúde do ativo" icone={TrendingUp}>
                    <LinhaInfo
                      icone={CheckCircle2}
                      label="Disponibilidade"
                      valor={ativo.disponivel ? 'Disponível para uso' : 'Indisponível'}
                    />
                    <LinhaInfo
                      icone={AlertTriangle}
                      label="Classe manual"
                      valor={`Classe ${LABELS_CLASSE[ativo.classe]}`}
                    />
                    {ativo.classe_calculada &&
                      ativo.classe_calculada !== ativo.classe && (
                        <LinhaInfo
                          icone={Info}
                          label="Classe calculada (divergência)"
                          valor={`Classe ${LABELS_CLASSE[ativo.classe_calculada]}`}
                        />
                      )}
                    <LinhaInfo
                      icone={Activity}
                      label="Eventos abertos"
                      valor={eventos?.total ?? 0}
                    />
                  </Bloco>

                  {temEventos && (
                    <div className="md:col-span-2">
                      <Bloco
                        titulo={`Eventos recentes (${eventos?.items.length ?? 0})`}
                        icone={Clock}
                        acao={
                          <button
                            type="button"
                            className="text-[10px] font-semibold text-accent hover:underline"
                          >
                            Ver todos
                          </button>
                        }
                      >
                        <div className="flex flex-col">
                          {eventos!.items.map((e) => (
                            <ItemEvento key={e.id} evento={e} />
                          ))}
                        </div>
                      </Bloco>
                    </div>
                  )}
                </div>
              )}

              {abaAtiva === 'sub-ativos' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 rounded-lg border border-border-sub bg-subcard p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/12 text-accent">
                      <ListChecks size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-text">
                        {totalSubAtivos} sub-ativo{totalSubAtivos !== 1 ? 's' : ''} vinculado{totalSubAtivos !== 1 ? 's' : ''}
                      </p>
                      <p className="text-[11px] text-text-ter">
                        Itens como rádios, cadeiras, equipamentos vinculados a este ativo
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubAberto(true)}
                      className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-accent-hover"
                    >
                      Ver todos
                      <ChevronRight size={12} />
                    </button>
                  </div>

                  {carregandoSubs ? (
                    <div className="h-20 animate-pulse rounded-lg bg-hover" />
                  ) : totalSubAtivos === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-subcard p-8 text-center">
                      <Package size={28} className="opacity-30" />
                      <p className="text-[12px] font-medium text-text">Nenhum sub-ativo</p>
                      <p className="text-[10.5px] text-text-ter">
                        Este ativo ainda não tem sub-ativos cadastrados
                      </p>
                    </div>
                  ) : (
                    <TicketInterno
                      icone={ListChecks}
                      titulo="Lista completa"
                      subtitulo="Ver todos os sub-ativos com busca e filtros"
                      contagem={totalSubAtivos}
                      onClick={() => setSubAberto(true)}
                      cor="azul"
                      carregando={false}
                    />
                  )}
                </div>
              )}

              {abaAtiva === 'pneus' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3 rounded-lg border border-border-sub bg-subcard p-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#04B2D9]/12 text-[#04B2D9]">
                      <CircleDot size={20} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-text">
                        {totalPneus} pneu{totalPneus !== 1 ? 's' : ''} vinculado{totalPneus !== 1 ? 's' : ''}
                      </p>
                      <p className="text-[11px] text-text-ter">
                        Desenho do veículo com distribuição por eixo e lado
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPneusAberto(true)}
                      className="flex items-center gap-1.5 rounded bg-[#04B2D9] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#04B2D9]/90"
                    >
                      Ver esquema
                      <ChevronRight size={12} />
                    </button>
                  </div>

                  {carregandoPneus ? (
                    <div className="h-20 animate-pulse rounded-lg bg-hover" />
                  ) : totalPneus === 0 ? (
                    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-subcard p-8 text-center">
                      <CircleDot size={28} className="opacity-30" />
                      <p className="text-[12px] font-medium text-text">Nenhum pneu</p>
                      <p className="text-[10.5px] text-text-ter">
                        Este ativo ainda não tem pneus cadastrados
                      </p>
                    </div>
                  ) : (
                    <TicketInterno
                      icone={CircleDot}
                      titulo="Esquema completo"
                      subtitulo="Vista de cima com pneus por eixo e lado"
                      contagem={totalPneus}
                      onClick={() => setPneusAberto(true)}
                      cor="ciano"
                      carregando={false}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* FOOTER */}
        {!isLoading && ativo && (
          <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[10px] text-text-ter">
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Sparkles size={9} className="text-accent/70" />
                ID interno: <strong className="text-text-sec">{ativo.id}</strong>
              </span>
              {ativo.classe_calculada &&
                ativo.classe_calculada !== ativo.classe && (
                  <span className="flex items-center gap-1 text-c">
                    <AlertTriangle size={9} />
                    Classe calculada difere
                  </span>
                )}
            </span>
            <span>Atualizado recentemente</span>
          </div>
        )}
      </AnimatedModal>

      {ativoCodigo && (
        <>
          <SubAtivosDoAtivoDrawer
            ativoCodigo={ativoCodigo}
            aberto={subAberto}
            onFechar={() => setSubAberto(false)}
          />
          <EsquemaPneus
            ativoCodigo={ativoCodigo}
            aberto={pneusAberto}
            onFechar={() => setPneusAberto(false)}
          />
        </>
      )}
    </>
  );
}