import { useEffect } from 'react';
import { X, Crosshair, Eraser } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useFilterStore } from '@/stores/filter-store';
import { CORES_CLASSE, LABELS_CLASSE, type Classe } from '@/lib/classes-config';
import { apiFetch } from '@/lib/api/client';
import { cn } from '@/lib/utils';

type AtivoDetalhe = {
  id: number;
  codigo: string;
  placa: string | null;
  contrato: string | null;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  classe: Classe;
  classe_calculada: Classe | null;
  pendencias_abertas: string | null;
  disponivel: boolean;
  subAtivos?: Array<{
    id: number;
    codigo: string;
    classe: Classe;
    tipo: string | null;
    status: string | null;
    observacoes: string | null;
  }>;
};

type SubAtivoDetalhe = {
  id: number;
  codigo: string;
  tipo: string | null;
  numero_serie: string | null;
  marca: string | null;
  modelo: string | null;
  status: string | null;
  observacoes: string | null;
  classe: Classe;
  ativo_pai_id: number;
};

function ClasseTag({ classe }: { classe: Classe }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold"
      style={{
        backgroundColor: `${CORES_CLASSE[classe]}73`,
        color:
          classe === 'A' || classe === 'B' || classe === 'C' ? '#0A0C12' : '#FFFFFF',
      }}
    >
      Classe {LABELS_CLASSE[classe]}
    </span>
  );
}

export function InspectorSheet() {
  const selecionado = useFilterStore((s) => s.selecionado);
  const setSelecionado = useFilterStore((s) => s.setSelecionado);
  const setFoco = useFilterStore((s) => s.setFoco);
  const focoId = useFilterStore((s) => s.focoId);

  const aberto = !!selecionado;

  // ESC fecha
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelecionado(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [aberto, setSelecionado]);

  const detalheQuery = useQuery({
    queryKey: ['inspector', selecionado?.tipo, selecionado?.id],
    queryFn: async () => {
      if (!selecionado) return null;
      const path =
        selecionado.tipo === 'ativo'
          ? `/ativos/${selecionado.id}`
          : `/sub-ativos/${selecionado.id}`;
      try {
        return await apiFetch<AtivoDetalhe | SubAtivoDetalhe>(path);
      } catch {
        return null;
      }
    },
    enabled: !!selecionado,
    staleTime: 10_000,
  });

  if (!selecionado) return null;

  const detalhe = detalheQuery.data;
  const ehAtivo = selecionado.tipo === 'ativo';

  return (
    <>
      {/* Overlay */}
      <div
        className={cn(
          'fixed inset-0 z-[89] bg-black/40 transition-opacity',
          aberto ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => setSelecionado(null)}
      />

      {/* Painel */}
      <aside
        className={cn(
          'fixed top-0 right-0 bottom-0 z-[90] flex w-full max-w-[380px] flex-col border-l border-border bg-card shadow-[-12px_0_32px_rgba(0,0,0,0.2)]',
          'transition-transform duration-300',
          aberto ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        {/* Header */}
        <div className="relative border-b border-border bg-[linear-gradient(180deg,rgba(4,75,217,0.06),transparent_100%)] p-5">
          <button
            type="button"
            onClick={() => setSelecionado(null)}
            className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded border border-border text-xs text-text-sec transition hover:border-accent hover:bg-accent hover:text-white"
            aria-label="Fechar inspector"
          >
            <X size={12} />
          </button>
          <div className="mb-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-[#04B2D9]">
            {ehAtivo ? 'Ativo' : 'Sub-ativo'}
          </div>
          <div className="mb-0.5 text-lg font-bold text-text">{selecionado.id}</div>
          <div className="text-[11.5px] text-text-sec">
            {detalhe && ehAtivo
              ? `${(detalhe as AtivoDetalhe).placa ?? '—'} · Contrato ${(detalhe as AtivoDetalhe).contrato ?? '—'}`
              : detalhe && !ehAtivo
                ? `Vinculado a ${(detalhe as SubAtivoDetalhe).ativo_pai_id} · Sub-ativo`
                : 'Carregando...'}
          </div>
        </div>

        {/* Ações */}
        {ehAtivo && !focoId && (
          <div className="flex gap-2 border-b border-border px-5 py-3">
            <button
              type="button"
              onClick={() => setFoco(selecionado.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded bg-accent px-2.5 py-2 text-[11.5px] font-semibold text-white transition hover:bg-accent-hover"
            >
              <Crosshair size={12} />
              Focar no dashboard
            </button>
            <button
              type="button"
              onClick={() => setSelecionado(null)}
              className="flex items-center justify-center gap-1.5 rounded border border-border bg-subcard px-2.5 py-2 text-[11.5px] font-semibold text-text-sec transition hover:bg-hover hover:text-text"
            >
              <Eraser size={12} />
              Limpar
            </button>
          </div>
        )}

        {/* Corpo */}
        <div className="flex-1 overflow-y-auto p-5">
          {detalheQuery.isLoading && (
            <p className="text-xs italic text-text-ter">Carregando dados...</p>
          )}

          {!detalheQuery.isLoading && !detalhe && (
            <p className="text-xs italic text-text-ter">
              Não foi possível carregar os detalhes. O endpoint `/ativos/:codigo` pode não existir
              ainda no backend.
            </p>
          )}

          {detalhe && ehAtivo && (
            <>
              <div className="mb-5">
                <h4 className="mb-2 text-[9.5px] font-bold uppercase tracking-[0.1em] text-text-ter">
                  Situação
                </h4>
                <div className="rounded border border-border-sub bg-subcard p-3 border-l-[3px] border-l-accent">
                  <div className="mb-1.5 flex items-center justify-between">
                    <ClasseTag classe={(detalhe as AtivoDetalhe).classe} />
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[10px] font-bold',
                        (detalhe as AtivoDetalhe).disponivel
                          ? 'bg-a/20 text-a'
                          : 'bg-d/20 text-d',
                      )}
                    >
                      {(detalhe as AtivoDetalhe).disponivel ? 'Disponível' : 'Indisponível'}
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-relaxed text-text-sec">
                    {(detalhe as AtivoDetalhe).pendencias_abertas ?? '—'}
                  </p>
                </div>
              </div>

              {(detalhe as AtivoDetalhe).subAtivos &&
                (detalhe as AtivoDetalhe).subAtivos!.length > 0 && (
                  <div>
                    <h4 className="mb-2 flex items-center justify-between text-[9.5px] font-bold uppercase tracking-[0.1em] text-text-ter">
                      Sub-ativos vinculados
                      <span className="rounded-full bg-[#04B2D9]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#04B2D9]">
                        {(detalhe as AtivoDetalhe).subAtivos!.length}
                      </span>
                    </h4>
                    <div className="flex flex-col gap-1">
                      {(detalhe as AtivoDetalhe).subAtivos!.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelecionado({ id: s.codigo, tipo: 'subativo' })}
                          className="flex items-center justify-between rounded border border-border-sub bg-subcard px-2 py-1.5 text-[11.5px] transition hover:border-[#04B2D9] hover:bg-[#04B2D9]/5"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] text-[#04B2D9] opacity-70">└─</span>
                            <span className="text-text">{s.codigo}</span>
                          </div>
                          <ClasseTag classe={s.classe} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
            </>
          )}

          {detalhe && !ehAtivo && (
            <div className="mb-5">
              <h4 className="mb-2 text-[9.5px] font-bold uppercase tracking-[0.1em] text-text-ter">
                Situação
              </h4>
              <div className="rounded border border-border-sub bg-subcard p-3 border-l-[3px] border-l-accent">
                <div className="mb-1.5">
                  <ClasseTag classe={(detalhe as SubAtivoDetalhe).classe} />
                </div>
                <p className="text-[11.5px] leading-relaxed text-text-sec">
                  {(detalhe as SubAtivoDetalhe).observacoes ?? '—'}
                </p>
              </div>

              {(detalhe as SubAtivoDetalhe).marca && (
                <div className="mt-3 text-[11.5px] text-text-sec">
                  <strong className="text-text">Marca/Modelo:</strong>{' '}
                  {(detalhe as SubAtivoDetalhe).marca} /{' '}
                  {(detalhe as SubAtivoDetalhe).modelo ?? '—'}
                </div>
              )}
              {(detalhe as SubAtivoDetalhe).numero_serie && (
                <div className="mt-1 text-[11.5px] text-text-sec">
                  <strong className="text-text">Nº série:</strong>{' '}
                  {(detalhe as SubAtivoDetalhe).numero_serie}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}