import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Pencil,
  Trash2,
  Copy,
  Check,
  Package,
  Box,
  Hash,
  Tag,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Truck,
  ChevronRight,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { BadgeClasse, BadgeDisponibilidade } from '@/components/detalhes/badges';
import { Bloco, ItemEvento, LinhaInfo, StatCard } from '@/components/detalhes/blocos';
import { diasDesde, formatarData } from '@/components/detalhes/helpers';
import { cn } from '@/lib/utils';

/* ============================================================
   TIPOS
   ============================================================ */

type SubAtivo = {
  id: number;
  codigo: string;
  ativo_pai_id: number;
  ativo_pai_codigo: string;
  tipo: string | null;
  numero_serie: string | null;
  marca: string | null;
  modelo: string | null;
  status: string | null;
  observacoes: string | null;
  classe: Classe;
  classe_calculada: Classe | null;
  disponivel: boolean;
  excluido_em: string | null;
  criado_em: string;
  atualizado_em: string;
};

type Evento = {
  id: number;
  codigo: string | null;
  data_evento: string;
  tipo: string;
  descricao: string;
  status: string | null;
};

type RespostaEventos = { items: Evento[]; total: number };
type Aba = 'visao-geral' | 'eventos' | 'ativo-pai';

type Props = {
  subAtivoCodigo: string | null;
  aberto: boolean;
  onFechar: () => void;
  onEditar: (codigo: string) => void;
  onExcluir: (codigo: string) => void;
};

export function SubAtivoDetalhesModal({
  subAtivoCodigo,
  aberto,
  onFechar,
  onEditar,
  onExcluir,
}: Props) {
  const navigate = useNavigate();
  const [abaAtiva, setAbaAtiva] = useState<Aba>('visao-geral');
  const [codigoCopiado, setCodigoCopiado] = useState(false);

  const { data: subAtivo, isLoading } = useQuery({
    queryKey: ['sub-ativo-detalhes', subAtivoCodigo],
    queryFn: () => apiFetch<SubAtivo>(`/sub-ativos/${subAtivoCodigo}`),
    enabled: !!subAtivoCodigo && aberto,
    staleTime: 15_000,
  });

  const { data: eventos } = useQuery({
    queryKey: ['sub-ativo-eventos', subAtivoCodigo],
    queryFn: () =>
      apiFetch<RespostaEventos>('/eventos', {
        query: { sub_ativo: subAtivoCodigo ?? undefined, pageSize: 10 },
      }),
    enabled: !!subAtivoCodigo && aberto,
    staleTime: 15_000,
  });

  function copiarCodigo() {
    if (!subAtivo?.codigo) return;
    navigator.clipboard.writeText(subAtivo.codigo);
    setCodigoCopiado(true);
    toast.success(`Código ${subAtivo.codigo} copiado`);
    setTimeout(() => setCodigoCopiado(false), 2000);
  }

  function abrirAtivoPai() {
    if (!subAtivo?.ativo_pai_codigo) return;
    onFechar();
    navigate('/ativos');
  }

  const totalEventos = eventos?.total ?? 0;
  const temEventos = (eventos?.items ?? []).length > 0;

  return (
    <AnimatedModal aberto={aberto} onFechar={onFechar} maxWidth="max-w-4xl">
      {/* HEADER */}
      <div className="flex items-start justify-between border-b border-border bg-gradient-to-r from-accent/5 to-transparent px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
            <Package size={20} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                className="group flex items-center gap-1.5 font-mono text-base font-bold text-text hover:text-accent"
                title="Copiar código"
              >
                {subAtivo?.codigo ?? '...'}
                {codigoCopiado ? (
                  <Check size={12} className="text-a" />
                ) : (
                  <Copy size={12} className="opacity-0 transition-opacity group-hover:opacity-100" />
                )}
              </button>

              {subAtivo && (
                <>
                  <BadgeClasse classe={subAtivo.classe} size="sm" />
                  <BadgeDisponibilidade disponivel={subAtivo.disponivel} />
                </>
              )}
            </div>

            <p className="mt-1 text-[0.71875rem] text-text-sec">
              {subAtivo?.tipo ?? '—'}
              {subAtivo?.marca && ` · ${subAtivo.marca}`}
              {subAtivo?.modelo && ` / ${subAtivo.modelo}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => subAtivo && onEditar(subAtivo.codigo)}
            disabled={!subAtivo}
            className="flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
          >
            <Pencil size={11} />
            Editar
          </button>
          <button
            type="button"
            onClick={() => subAtivo && onExcluir(subAtivo.codigo)}
            disabled={!subAtivo}
            className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d disabled:opacity-50"
            title="Excluir sub-ativo"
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
      {!isLoading && subAtivo && (
        <div className="grid grid-cols-2 gap-2 border-b border-border bg-card px-5 py-3 sm:grid-cols-4">
          <StatCard
            icone={Tag}
            label="Tipo"
            valor={subAtivo.tipo ?? '—'}
            cor="info"
          />
          <StatCard
            icone={CheckCircle2}
            label="Disponibilidade"
            valor={subAtivo.disponivel ? 'Disponível' : 'Indisponível'}
            cor={subAtivo.disponivel ? 'bom' : 'ruim'}
          />
          <StatCard
            icone={Activity}
            label="Eventos"
            valor={totalEventos}
            cor={totalEventos > 0 ? 'alerta' : 'bom'}
          />
          <StatCard
            icone={Clock}
            label="Cadastrado"
            valor={diasDesde(subAtivo.criado_em) !== null ? `${diasDesde(subAtivo.criado_em)}d` : '—'}
            cor="neutro"
          />
        </div>
      )}

      {/* ABAS */}
      <div className="flex items-center gap-1 border-b border-border bg-card px-5 pt-2">
        {(
          [
            { id: 'visao-geral' as const, label: 'Visão geral', icone: FileText },
            { id: 'eventos' as const, label: `Eventos (${totalEventos})`, icone: Activity },
            { id: 'ativo-pai' as const, label: 'Ativo pai', icone: Truck },
          ] satisfies Array<{ id: Aba; label: string; icone: typeof FileText }>
        ).map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              className={cn(
                'relative flex items-center gap-1.5 rounded-t-md px-3 py-2 text-[0.71875rem] font-semibold transition',
                ativa ? 'text-accent' : 'text-text-sec hover:bg-hover hover:text-text',
              )}
            >
              <aba.icone size={12} />
              {aba.label}
              {ativa && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" />}
            </button>
          );
        })}
      </div>

      {/* BODY */}
      <div className="flex-1 overflow-y-auto p-5">
        {isLoading || !subAtivo ? (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="h-48 animate-pulse rounded-lg bg-hover" />
              <div className="h-48 animate-pulse rounded-lg bg-hover" />
            </div>
          </div>
        ) : (
          <>
            {abaAtiva === 'visao-geral' && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Identificação */}
                <Bloco titulo="Identificação" icone={Hash}>
                  <div className="group">
                    <LinhaInfo icone={Package} label="Código" valor={subAtivo.codigo} copiavel />
                    <LinhaInfo icone={Tag} label="Tipo" valor={subAtivo.tipo} />
                    <LinhaInfo icone={FileText} label="Número de série" valor={subAtivo.numero_serie} copiavel />
                    <LinhaInfo icone={Truck} label="Ativo pai" valor={subAtivo.ativo_pai_codigo} copiavel />
                  </div>
                </Bloco>

                {/* Fabricante */}
                <Bloco titulo="Fabricante" icone={Box}>
                  <LinhaInfo icone={Tag} label="Marca" valor={subAtivo.marca} />
                  <LinhaInfo icone={Tag} label="Modelo" valor={subAtivo.modelo} />
                  <LinhaInfo icone={CheckCircle2} label="Status físico" valor={subAtivo.status} />
                </Bloco>

                {/* Estado */}
                <Bloco titulo="Estado" icone={CheckCircle2}>
                  <LinhaInfo
                    icone={CheckCircle2}
                    label="Disponibilidade"
                    valor={subAtivo.disponivel ? 'Disponível para uso' : 'Indisponível'}
                  />
                  <LinhaInfo
                    icone={AlertTriangle}
                    label="Classe manual"
                    valor={`Classe ${LABELS_CLASSE[subAtivo.classe]}`}
                  />
                  {subAtivo.classe_calculada && subAtivo.classe_calculada !== subAtivo.classe && (
                    <LinhaInfo
                      icone={AlertTriangle}
                      label="Classe calculada (divergência)"
                      valor={`Classe ${LABELS_CLASSE[subAtivo.classe_calculada]}`}
                    />
                  )}
                </Bloco>

                {/* Observações */}
                <Bloco titulo="Observações" icone={FileText}>
                  <LinhaInfo
                    icone={FileText}
                    label="Localização / Notas"
                    valor={subAtivo.observacoes ?? '—'}
                  />
                </Bloco>

                {/* Datas */}
                <div className="md:col-span-2">
                  <Bloco titulo="Histórico" icone={Clock}>
                    <LinhaInfo icone={Clock} label="Criado em" valor={formatarData(subAtivo.criado_em)} />
                    <LinhaInfo icone={Clock} label="Atualizado em" valor={formatarData(subAtivo.atualizado_em)} />
                  </Bloco>
                </div>
              </div>
            )}

            {abaAtiva === 'eventos' && (
              <div className="flex flex-col gap-3">
                {!temEventos ? (
                  <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border bg-subcard p-10 text-center">
                    <Activity size={28} className="opacity-30" />
                    <p className="text-[0.75rem] font-medium text-text">Nenhum evento</p>
                    <p className="text-[0.65625rem] text-text-ter">
                      Este sub-ativo ainda não tem eventos registrados
                    </p>
                  </div>
                ) : (
                  <Bloco titulo={`Eventos recentes (${eventos!.items.length})`} icone={Activity}>
                    <div className="flex flex-col">
                      {eventos!.items.map((e) => (
                        <ItemEvento key={e.id} evento={e} />
                      ))}
                    </div>
                  </Bloco>
                )}
              </div>
            )}

            {abaAtiva === 'ativo-pai' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 rounded-lg border border-border-sub bg-subcard p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent/12 text-accent">
                    <Truck size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.5625rem] font-bold uppercase tracking-[0.06em] text-text-ter">
                      Ativo pai
                    </p>
                    <p className="font-mono text-base font-bold text-text">
                      {subAtivo.ativo_pai_codigo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={abrirAtivoPai}
                    className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-accent-hover"
                  >
                    Ver ativo
                    <ChevronRight size={12} />
                  </button>
                </div>

                <div className="rounded-lg border border-border-sub bg-card p-3">
                  <p className="text-[0.6875rem] leading-relaxed text-text-sec">
                    O sub-ativo <strong className="text-text">{subAtivo.codigo}</strong> está vinculado ao ativo{' '}
                    <strong className="text-text">{subAtivo.ativo_pai_codigo}</strong>. Toda a herança
                    patrimonial (contrato, disponibilidade do conjunto, localização física) vem do ativo pai.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* FOOTER */}
      {!isLoading && subAtivo && (
        <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[0.625rem] text-text-ter">
          <span className="flex items-center gap-3">
            <span>
              ID interno: <strong className="text-text-sec">{subAtivo.id}</strong>
            </span>
            {subAtivo.classe_calculada && subAtivo.classe_calculada !== subAtivo.classe && (
              <span className="flex items-center gap-1 text-c">
                <AlertTriangle size={9} />
                Classe calculada difere
              </span>
            )}
          </span>
          <span>{subAtivo.codigo}</span>
        </div>
      )}
    </AnimatedModal>
  );
}