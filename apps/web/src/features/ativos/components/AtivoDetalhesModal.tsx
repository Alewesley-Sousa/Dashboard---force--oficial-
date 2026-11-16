import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, Truck, Building2, Hash, Calendar, User, CheckCircle2, XCircle, FileText, ClipboardList, Pencil, Copy, Check, Trash2, ExternalLink, AlertTriangle, Info, Sparkles, Package, CircleDot, ChevronRight, Clock, TrendingUp, ListChecks, Activity } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api/client';
import { LABELS_CLASSE } from '@/lib/classes-config';
import { AnimatedModal } from '@/components/ui/AnimatedModal';
import { SubAtivosDoAtivoDrawer } from './SubAtivosDoAtivoDrawer';
import { EsquemaPneus } from './EsquemaPneus';
import { cn } from '@/lib/utils';
import { type Aba, type Ativo, type Props, type RespostaEventos, type RespostaSimples } from './ativo-detalhes/tipos';
import { BadgeClasse, BadgeDisponibilidade } from '@/components/detalhes/badges';
import { Bloco, ItemEvento, LinhaInfo, StatCard } from '@/components/detalhes/blocos';
import { SkeletonDetalhes, TicketInterno } from './ativo-detalhes/ticket';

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

              <p className="mt-1 text-[0.71875rem] text-text-sec">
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
              className="flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:border-accent hover:bg-accent-soft hover:text-accent disabled:opacity-50"
            >
              <Pencil size={11} />
              Editar
            </button>
            <button
              type="button"
              onClick={() => ativo && onExcluir(ativo.codigo)}
              disabled={!ativo}
              className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d disabled:opacity-50"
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
                  'relative flex items-center gap-1.5 rounded-t-md px-3 py-2 text-[0.71875rem] font-semibold transition',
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
                            className="text-[0.625rem] font-semibold text-accent hover:underline"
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
                      <p className="text-[0.8125rem] font-bold text-text">
                        {totalSubAtivos} sub-ativo{totalSubAtivos !== 1 ? 's' : ''} vinculado{totalSubAtivos !== 1 ? 's' : ''}
                      </p>
                      <p className="text-[0.6875rem] text-text-ter">
                        Itens como rádios, cadeiras, equipamentos vinculados a este ativo
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubAberto(true)}
                      className="flex items-center gap-1.5 rounded bg-accent px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-accent-hover"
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
                      <p className="text-[0.75rem] font-medium text-text">Nenhum sub-ativo</p>
                      <p className="text-[0.65625rem] text-text-ter">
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
                      <p className="text-[0.8125rem] font-bold text-text">
                        {totalPneus} pneu{totalPneus !== 1 ? 's' : ''} vinculado{totalPneus !== 1 ? 's' : ''}
                      </p>
                      <p className="text-[0.6875rem] text-text-ter">
                        Desenho do veículo com distribuição por eixo e lado
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPneusAberto(true)}
                      className="flex items-center gap-1.5 rounded bg-[#04B2D9] px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-[#04B2D9]/90"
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
                      <p className="text-[0.75rem] font-medium text-text">Nenhum pneu</p>
                      <p className="text-[0.65625rem] text-text-ter">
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
          <div className="flex items-center justify-between border-t border-border bg-subcard px-5 py-2 text-[0.625rem] text-text-ter">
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
