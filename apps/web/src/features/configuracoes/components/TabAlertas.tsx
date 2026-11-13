import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BellPlus, BellRing, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ENTIDADES,
  ROTULO_SEVERIDADE,
  descreverCondicao,
  type Severidade,
} from '@force/shared';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import {
  useAlertas,
  useAlternarAlerta,
  useExcluirAlerta,
  useSalvarAlerta,
  type AlertaSalvo,
} from '../hooks/useAlertas';
import { AlertaEditor } from './AlertaEditor';
import { editorDe, editorVazio, type EstadoEditor } from './alerta-estado';
import { MODELOS_ALERTA } from './modelos-alerta';

const COR_SEVERIDADE: Record<Severidade, string> = {
  info: 'bg-accent/10 text-accent',
  atencao: 'bg-c/10 text-[#8F6D2E]',
  critico: 'bg-d/10 text-d',
};

function mensagemDeErro(e: unknown, padrao: string): string {
  return e instanceof ApiError ? e.message : padrao;
}

function Interruptor({ ligado, onChange, rotulo }: { ligado: boolean; onChange: (v: boolean) => void; rotulo: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      title={ligado ? 'Ligado: aparece nas notificações' : 'Desligado'}
      onClick={() => onChange(!ligado)}
      className={cn('relative h-4 w-7 shrink-0 rounded-full transition', ligado ? 'bg-a' : 'bg-border')}
    >
      <span
        className={cn(
          'absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all',
          ligado ? 'left-3.5' : 'left-0.5',
        )}
      />
    </button>
  );
}

export function TabAlertas() {
  const { data: alertas = [], isLoading, isError } = useAlertas();
  const salvar = useSalvarAlerta();
  const alternar = useAlternarAlerta();
  const excluir = useExcluirAlerta();

  const [editor, setEditor] = useState<EstadoEditor | null>(null);
  const [excluindo, setExcluindo] = useState<AlertaSalvo | null>(null);

  function aoSalvar(r: Parameters<typeof salvar.mutate>[0]) {
    salvar.mutate(r, {
      onSuccess: () => {
        toast.success(r.id ? 'Alerta atualizado' : 'Alerta criado');
        setEditor(null);
      },
      onError: (e) => toast.error(mensagemDeErro(e, 'Não foi possível salvar o alerta')),
    });
  }

  function aoAlternar(a: AlertaSalvo, ativa: boolean) {
    alternar.mutate(
      { id: a.id, ativa },
      { onError: (e) => toast.error(mensagemDeErro(e, 'Não foi possível alterar')) },
    );
  }

  function confirmarExclusao() {
    if (!excluindo) return;
    excluir.mutate(excluindo.id, {
      onSuccess: () => {
        toast.success('Alerta excluído');
        setExcluindo(null);
      },
      onError: (e) => {
        toast.error(mensagemDeErro(e, 'Não foi possível excluir'));
        setExcluindo(null);
      },
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-accent/25 bg-accent/[0.04] p-3">
        <div className="flex max-w-2xl flex-col">
          <span className="text-[0.71875rem] font-bold text-text">Alertas personalizados</span>
          <span className="text-[0.625rem] leading-snug text-text-sec">
            Crie seus próprios alertas por condições, por exemplo "pneu com sulco abaixo de 4 mm <strong>e</strong> sem veículo".
            Alertas ligados aparecem no sino de notificações. Os alertas fixos do sistema (sulco, DOT, prazos de eventos…)
            seguem os limites de <strong>Regras</strong>.
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
        <Link
          to="/alertas"
          className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[0.6875rem] font-semibold text-text-sec transition hover:bg-hover"
        >
          <BellRing size={13} /> Central de alertas
        </Link>
        <button
          type="button"
          onClick={() => setEditor(editorVazio())}
          className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-[0.6875rem] font-semibold text-white transition hover:bg-accent-hover"
        >
          <BellPlus size={13} /> Novo alerta
        </button>
        </div>
      </div>

      {isError && (
        <div className="rounded border border-d/25 bg-d/[0.05] px-3 py-2 text-[0.65625rem] text-d">
          Não foi possível carregar os alertas. Se acabou de atualizar o sistema, rode <code>pnpm db:migrate</code> e reinicie a API.
        </div>
      )}

      {!isLoading && !isError && alertas.length === 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-dashed border-border bg-card p-4">
          <div className="flex items-center gap-2 text-[0.71875rem] font-semibold text-text">
            <Sparkles size={14} className="text-accent" /> Comece por um modelo
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            {MODELOS_ALERTA.map((m) => (
              <button
                key={m.titulo}
                type="button"
                onClick={() => setEditor(m.estado)}
                className="flex flex-col items-start gap-0.5 rounded-lg border border-border-sub bg-subcard p-3 text-left transition hover:border-accent/50 hover:shadow-sm"
              >
                <span className="text-[0.71875rem] font-semibold text-text">{m.titulo}</span>
                <span className="text-[0.625rem] text-text-sec">{m.descricao}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {alertas.length > 0 && (
        <ul className="flex flex-col gap-2">
          {alertas.map((a) => (
            <li
              key={a.id}
              className={cn(
                'flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm',
                !a.ativa && 'opacity-60',
              )}
            >
              <Interruptor ligado={a.ativa} onChange={(v) => aoAlternar(a, v)} rotulo={`Ativar alerta ${a.nome}`} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-[0.75rem] font-semibold text-text">{a.nome}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[0.5625rem] font-bold uppercase', COR_SEVERIDADE[a.severidade])}>
                    {ROTULO_SEVERIDADE[a.severidade]}
                  </span>
                  <span className="rounded-full bg-subcard px-2 py-0.5 text-[0.5625rem] font-semibold text-text-sec">
                    {ENTIDADES[a.entidade].label}
                  </span>
                </div>
                <p className="mt-0.5 text-[0.65625rem] leading-snug text-text-sec">
                  {a.condicoes
                    .map((c) => descreverCondicao(a.entidade, c))
                    .join(a.combinador === 'todas' ? '  e  ' : '  ou  ')}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setEditor(editorDe(a))}
                  title="Editar"
                  className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-accent-soft hover:text-accent"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setExcluindo(a)}
                  title="Excluir"
                  className="flex h-7 w-7 pointer-coarse:h-10 pointer-coarse:w-10 items-center justify-center rounded text-text-sec transition hover:bg-d/15 hover:text-d"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editor && (
        <AlertaEditor
          key={editor.id ?? 'novo'}
          inicial={editor}
          salvando={salvar.isPending}
          onSalvar={aoSalvar}
          onFechar={() => setEditor(null)}
        />
      )}

      <ConfirmDialog
        aberto={!!excluindo}
        titulo="Excluir este alerta?"
        descricao={`"${excluindo?.nome ?? ''}" deixa de existir e some das notificações. Para só pausar, desligue o interruptor.`}
        variante="danger"
        textoConfirmar="Excluir"
        carregando={excluir.isPending}
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}
