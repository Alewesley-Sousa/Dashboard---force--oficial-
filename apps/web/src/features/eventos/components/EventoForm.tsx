import { useMemo, useState } from 'react';
import {
  WizardForm,
  FieldTextarea,
  FieldCombobox,
  FieldClassSelector,
  FieldDatePicker,
  type Etapa,
} from '@/components/form';
import { TIPOS_EVENTO, uniq } from '@/lib/constantes';
import {
  useOpcoesEventos,
  verificarAtivo,
  verificarSubAtivo,
} from '../hooks/useEventos';
import { EventoCreateSchema, EventoUpdateSchema } from '@force/shared';
import type { EventoResponse } from '../hooks/useEventosMutations';
import {
  Truck,
  Package,
  AlertCircle,
  Info,
  ChevronRight,
  Activity,
  FileText,
  User,
  Link as LinkIcon,
  ClipboardList,
  Wrench,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  aberto: boolean;
  modo: 'criar' | 'editar';
  dadosIniciais?: EventoResponse | null;
  onFechar: () => void;
  onSalvar: (dados: Record<string, unknown>) => Promise<void>;
};

/* ============================================================
   HELPERS
   ============================================================ */

function prepararIniciais(
  e: EventoResponse | null | undefined,
): Record<string, unknown> | undefined {
  if (!e) return undefined;
  return {
    codigo: e.codigo ?? '',
    data_evento: e.data_evento,
    ativo: e.ativo_codigo ?? '',
    sub_ativo: e.sub_ativo_codigo ?? '',
    tipo: e.tipo,
    descricao: e.descricao,
    diagnostico: e.diagnostico ?? '',
    classe_momento: e.classe_momento ?? undefined,
    recomendacao: e.recomendacao ?? '',
    prazo: e.prazo ?? '',
    responsavel: e.responsavel ?? '',
    status: e.status ?? '',
    validado_por: e.validado_por ?? '',
    evidencia_link: e.evidencia_link ?? '',
    observacoes: e.observacoes ?? '',
  };
}

function dataHoje(): string {
  return new Date().toISOString().slice(0, 10);
}

function IconeTipoEvento({ tipo }: { tipo: string }) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('avaria')) return AlertCircle;
  if (t.includes('vistoria')) return ClipboardList;
  if (t.includes('manuten')) return Wrench;
  if (t.includes('moviment')) return MapPin;
  return FileText;
}

/* ============================================================
   COMPONENTE: CARD DE ALVO (ATIVO OU SUB-ATIVO)
   ============================================================ */

function CardAlvo({
  tipo,
  codigo,
  descricao,
  ativo,
  onClick,
}: {
  tipo: 'ativo' | 'sub_ativo';
  codigo: string;
  descricao: string;
  ativo: boolean;
  onClick: () => void;
}) {
  const ehAtivo = tipo === 'ativo';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group relative flex w-full items-start gap-3 overflow-hidden rounded-xl border-2 p-3 text-left transition-all duration-200',
        ativo
          ? ehAtivo
            ? 'border-accent bg-accent/[0.06] shadow-[0_4px_14px_rgba(4,75,217,0.15)]'
            : 'border-[#04B2D9] bg-[#04B2D9]/[0.06] shadow-[0_4px_14px_rgba(4,178,217,0.15)]'
          : 'border-border bg-card hover:border-accent/40',
      )}
    >
      {ativo && (
        <span
          className={cn(
            'absolute left-0 top-0 h-full w-1',
            ehAtivo ? 'bg-accent' : 'bg-[#04B2D9]',
          )}
        />
      )}

      <div
        className={cn(
          'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-transform group-hover:scale-105',
          ativo
            ? ehAtivo
              ? 'bg-accent text-white'
              : 'bg-[#04B2D9] text-white'
            : ehAtivo
              ? 'bg-accent/10 text-accent'
              : 'bg-[#04B2D9]/10 text-[#04B2D9]',
        )}
      >
        {ehAtivo ? <Truck size={20} /> : <Package size={20} />}
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <span
          className={cn(
            'text-[0.625rem] font-bold uppercase tracking-[0.06em]',
            ativo
              ? ehAtivo
                ? 'text-accent'
                : 'text-[#04B2D9]'
              : 'text-text-ter',
          )}
        >
          {ehAtivo ? 'Ativo (veículo)' : 'Sub-ativo (item)'}
        </span>
        <span className="truncate text-[0.8125rem] font-bold text-text">
          {ehAtivo
            ? 'Avaria, vistoria ou manutenção no veículo'
            : 'Item vinculado ao veículo'}
        </span>
        <span className="truncate text-[0.65625rem] text-text-ter">{descricao}</span>
      </div>

      {ativo && (
        <CheckCircle2
          size={16}
          className={cn(
            'mt-1 shrink-0',
            ehAtivo ? 'text-accent' : 'text-[#04B2D9]',
          )}
        />
      )}

      {!ativo && (
        <ChevronRight
          size={14}
          className="mt-1 shrink-0 text-text-ter transition-transform group-hover:translate-x-0.5"
        />
      )}

      {codigo && (
        <div className="absolute bottom-1 right-2 rounded bg-card px-1.5 py-0.5 font-mono text-[0.5625rem] font-bold text-text-ter shadow-sm">
          {codigo}
        </div>
      )}
    </button>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function EventoForm({
  aberto,
  modo,
  dadosIniciais,
  onFechar,
  onSalvar,
}: Props) {
  const schema = modo === 'criar' ? EventoCreateSchema : EventoUpdateSchema;
  const { data: opcoes } = useOpcoesEventos();

  const [alvo, setAlvo] = useState<'ativo' | 'sub_ativo'>(
    dadosIniciais?.sub_ativo_codigo ? 'sub_ativo' : 'ativo',
  );

  /* ---------- Listas sugeridas ---------- */
  const ativosSugeridos = useMemo(
    () =>
      (opcoes?.ativos ?? []).map((a) => {
        const partes = [a.codigo];
        if (a.placa) partes.push(a.placa);
        if (a.contrato) partes.push(`· ${a.contrato}`);
        if (a.tipo) partes.push(`(${a.tipo})`);
        return partes.join(' — ');
      }),
    [opcoes?.ativos],
  );

  const subAtivosSugeridos = useMemo(
    () =>
      (opcoes?.sub_ativos ?? []).map((s) => {
        const partes = [s.codigo];
        if (s.tipo) partes.push(s.tipo);
        if (s.marca) partes.push(`· ${s.marca}`);
        partes.push(`(pai: ${s.ativo_pai_codigo})`);
        return partes.join(' — ');
      }),
    [opcoes?.sub_ativos],
  );

  const tiposSugeridos = useMemo(
    () => uniq([...TIPOS_EVENTO, ...(opcoes?.tipos ?? [])]),
    [opcoes?.tipos],
  );

  const responsaveisSugeridos = useMemo(
    () => uniq(opcoes?.responsaveis ?? []),
    [opcoes?.responsaveis],
  );

  const statusSugeridos = useMemo(
    () =>
      uniq([
        'Aberto',
        'Em andamento',
        'Resolvido',
        'Cancelado',
        ...(opcoes?.status ?? []),
      ]),
    [opcoes?.status],
  );

  /* ---------- Etapas ---------- */
  const etapas: Etapa[] = [
    /* ============== ETAPA 1 — CONTEXTO ============== */
    {
      id: 'contexto',
      titulo: 'Contexto do evento',
      descricao:
        'Defina data, alvo e tipo de evento. O alvo pode ser um veículo completo (ativo) ou um item específico (sub-ativo).',
      obrigatoria: true,
      campos: ['data_evento', 'ativo', 'sub_ativo', 'tipo', 'descricao'],
      conteudo: (d, set, err) => {
        const dataEvento = String(d.data_evento ?? '');
        const alvoCodigo =
          alvo === 'ativo'
            ? String(d.ativo ?? '')
            : String(d.sub_ativo ?? '');
        const tipoEvento = String(d.tipo ?? '');
        const IconeTipo = IconeTipoEvento({ tipo: tipoEvento });

        return (
          <div className="flex flex-col gap-5">
            {/* Data do evento — DatePicker customizado */}
            <FieldDatePicker
              label="Data do evento"
              value={dataEvento}
              onChange={(v) => set('data_evento', v)}
              erro={err.data_evento}
              obrigatorio
              maxDate={dataHoje()}
              helpText="O evento pode ser registrado retroativamente."
            />

            {/* Toggle Ativo / Sub-ativo */}
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
                <Activity size={12} className="text-accent" />
                Aponta para
                <span className="text-d">*</span>
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <CardAlvo
                  tipo="ativo"
                  codigo={alvo === 'ativo' ? String(d.ativo ?? '') : ''}
                  descricao="Registrar evento no veículo inteiro"
                  ativo={alvo === 'ativo'}
                  onClick={() => {
                    setAlvo('ativo');
                    set('sub_ativo', '');
                  }}
                />
                <CardAlvo
                  tipo="sub_ativo"
                  codigo={alvo === 'sub_ativo' ? String(d.sub_ativo ?? '') : ''}
                  descricao="Registrar evento em um item específico"
                  ativo={alvo === 'sub_ativo'}
                  onClick={() => {
                    setAlvo('sub_ativo');
                    set('ativo', '');
                  }}
                />
              </div>
            </div>

            {/* Combobox do alvo */}
            {alvo === 'ativo' ? (
              <FieldCombobox
                label="Ativo específico"
                value={String(d.ativo ?? '')}
                onChange={(v) => set('ativo', v.split(' — ')[0].trim())}
                opcoes={ativosSugeridos}
                erro={err.ativo}
                obrigatorio
                permitirCriar={false}
                placeholder="Buscar ativo por código, placa ou contrato..."
                helpText={`${opcoes?.ativos.length ?? 0} ativos disponíveis`}
              />
            ) : (
              <FieldCombobox
                label="Sub-ativo específico"
                value={String(d.sub_ativo ?? '')}
                onChange={(v) => set('sub_ativo', v.split(' — ')[0].trim())}
                opcoes={subAtivosSugeridos}
                erro={err.sub_ativo}
                obrigatorio
                permitirCriar={false}
                placeholder="Buscar sub-ativo por código, tipo ou ativo pai..."
                helpText={`${opcoes?.sub_ativos.length ?? 0} sub-ativos disponíveis`}
              />
            )}

            {/* Tipo do evento */}
            <FieldCombobox
              label="Tipo de evento"
              value={String(d.tipo ?? '')}
              onChange={(v) => set('tipo', v)}
              opcoes={tiposSugeridos}
              erro={err.tipo}
              obrigatorio
              labelCriar="Criar tipo"
              helpText="Avaria, vistoria, manutenção, movimentação..."
            />

            {/* Preview do tipo escolhido */}
            {tipoEvento && (
              <div className="flex items-center gap-2 rounded-lg border border-accent/20 bg-accent/[0.04] px-3 py-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <IconeTipo size={16} />
                </div>
                <div className="flex flex-col">
                  <span className="text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                    Tipo selecionado
                  </span>
                  <span className="text-[0.75rem] font-semibold text-text">
                    {tipoEvento}
                  </span>
                </div>
              </div>
            )}

            {/* Descrição */}
            <FieldTextarea
              label="Descrição"
              value={String(d.descricao ?? '')}
              onChange={(v) => set('descricao', v)}
              erro={err.descricao}
              obrigatorio
              placeholder="Descreva o que aconteceu, quando e onde..."
              rows={4}
              helpText={`${String(d.descricao ?? '').length} caracteres`}
            />

            {/* Preview do alvo escolhido */}
            {alvoCodigo && (
              <div
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-2',
                  alvo === 'ativo'
                    ? 'border-accent/30 bg-accent/[0.04]'
                    : 'border-[#04B2D9]/30 bg-[#04B2D9]/[0.04]',
                )}
              >
                <Info
                  size={12}
                  className={
                    alvo === 'ativo' ? 'text-accent' : 'text-[#04B2D9]'
                  }
                />
                <span className="text-[0.6875rem] text-text-sec">
                  Evento será registrado em{' '}
                  <strong className="text-text">{alvoCodigo}</strong>
                </span>
              </div>
            )}
          </div>
        );
      },
      validarEtapa: async (d): Promise<Record<string, string> | null> => {
        if (alvo === 'ativo') {
          const codigo = String(d.ativo ?? '').trim();
          if (!codigo) return { ativo: 'Selecione um ativo' };
          const existe = await verificarAtivo(codigo);
          if (!existe) {
            return { ativo: `Ativo "${codigo}" não existe ou está na lixeira` };
          }
        } else {
          const codigo = String(d.sub_ativo ?? '').trim();
          if (!codigo) return { sub_ativo: 'Selecione um sub-ativo' };
          const existe = await verificarSubAtivo(codigo);
          if (!existe) {
            return {
              sub_ativo: `Sub-ativo "${codigo}" não existe ou está na lixeira`,
            };
          }
        }
        return null;
      },
    },

    /* ============== ETAPA 2 — DETALHES ============== */
    {
      id: 'detalhes',
      titulo: 'Diagnóstico e fechamento',
      descricao:
        'Análise técnica e dados operacionais. Todos os campos são opcionais — preencha o que tiver disponível.',
      obrigatoria: false,
      campos: [
        'diagnostico',
        'classe_momento',
        'recomendacao',
        'prazo',
        'responsavel',
        'status',
        'validado_por',
        'evidencia_link',
        'observacoes',
      ],
      conteudo: (d, set, err) => (
        <div className="flex flex-col gap-5">
          {/* Diagnóstico */}
          <div className="rounded-xl border border-border-sub bg-subcard/50 p-3">
            <div className="mb-2 flex items-center gap-1.5">
              <ClipboardList size={12} className="text-accent" />
              <span className="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                Análise técnica
              </span>
            </div>
            <FieldTextarea
              label="Diagnóstico técnico"
              value={String(d.diagnostico ?? '')}
              onChange={(v) => set('diagnostico', v)}
              erro={err.diagnostico}
              placeholder="Análise técnica do problema ou situação..."
              rows={3}
            />
          </div>

          {/* Classe no momento */}
          <FieldClassSelector
            label="Classe no momento do evento"
            value={(d.classe_momento as 'A' | 'B' | 'C' | 'D' | 'ND') ?? 'ND'}
            onChange={(v) => set('classe_momento', v === 'ND' ? undefined : v)}
            erro={err.classe_momento}
            helpText="Classe do ativo/sub-ativo no momento em que o evento foi registrado."
          />

          {/* Recomendação */}
          <FieldTextarea
            label="Recomendação"
            value={String(d.recomendacao ?? '')}
            onChange={(v) => set('recomendacao', v)}
            erro={err.recomendacao}
            placeholder="O que precisa ser feito para resolver..."
            rows={2}
          />

          {/* Prazo + Responsável */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldDatePicker
              label="Prazo"
              value={String(d.prazo ?? '')}
              onChange={(v) => set('prazo', v)}
              erro={err.prazo}
              minDate={dataHoje()}
              helpText="Data limite para resolução."
            />

            <FieldCombobox
              label="Responsável"
              value={String(d.responsavel ?? '')}
              onChange={(v) => set('responsavel', v)}
              opcoes={responsaveisSugeridos}
              erro={err.responsavel}
              labelCriar="Adicionar responsável"
              helpText="Quem está cuidando do evento."
            />
          </div>

          {/* Status + Validado por */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldCombobox
              label="Status"
              value={String(d.status ?? '')}
              onChange={(v) => set('status', v)}
              opcoes={statusSugeridos}
              erro={err.status}
              labelCriar="Criar status"
              helpText="Aberto, Em andamento, Resolvido, Cancelado..."
            />
            <div className="flex flex-col gap-1.5">
              <label className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
                <User size={12} className="text-accent" />
                Validado por
              </label>
              <input
                type="text"
                value={String(d.validado_por ?? '')}
                onChange={(e) => set('validado_por', e.target.value)}
                placeholder="Quem validou o evento"
                className={cn(
                  'rounded-lg border bg-card px-3 py-2.5 text-[0.8125rem] text-text placeholder:text-text-ter',
                  'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20',
                  err.validado_por ? 'border-d' : 'border-border',
                )}
              />
              {err.validado_por && (
                <span className="text-[0.6875rem] font-medium text-d">
                  {err.validado_por}
                </span>
              )}
            </div>
          </div>

          {/* Evidência */}
          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-text-sec">
              <LinkIcon size={12} className="text-accent" />
              Link de evidência
            </label>
            <input
              type="url"
              value={String(d.evidencia_link ?? '')}
              onChange={(e) => set('evidencia_link', e.target.value)}
              placeholder="https://... (foto, PDF, vídeo, documento)"
              className={cn(
                'rounded-lg border bg-card px-3 py-2.5 text-[0.8125rem] text-text placeholder:text-text-ter',
                'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20',
                err.evidencia_link ? 'border-d' : 'border-border',
              )}
            />
            {err.evidencia_link && (
              <span className="text-[0.6875rem] font-medium text-d">
                {err.evidencia_link}
              </span>
            )}
          </div>

          {/* Observações */}
          <FieldTextarea
            label="Observações adicionais"
            value={String(d.observacoes ?? '')}
            onChange={(v) => set('observacoes', v)}
            erro={err.observacoes}
            placeholder="Notas complementares..."
            rows={2}
          />
        </div>
      ),
    },
  ];

  return (
    <WizardForm
      titulo="evento"
      etapas={etapas}
      schema={schema}
      dadosIniciais={prepararIniciais(dadosIniciais)}
      aberto={aberto}
      onFechar={onFechar}
      onSalvar={onSalvar}
      modo={modo}
    />
  );
}