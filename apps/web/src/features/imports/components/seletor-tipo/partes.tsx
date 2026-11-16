import { useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TemplateImportacao } from '../../lib/templates';
import { type OpcaoTipo } from './tipos-config';

/* ============================================================
   SUBCOMPONENTE: CARD DE TIPO (grid 3 colunas)
   ============================================================ */

export function CardTipoGrid({
  opcao,
  ativo,
  onClick,
  onVerTemplate,
  template,
  disabled,
  temArquivo,
  contagem,
  index,
}: {
  opcao: OpcaoTipo;
  ativo: boolean;
  onClick: () => void;
  onVerTemplate?: () => void;
  template?: TemplateImportacao;
  disabled?: boolean;
  temArquivo: boolean;
  contagem?: number;
  index: number;
}) {
  const [hovered, setHovered] = useState(false);
  const Icone = opcao.icone;

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      disabled={disabled}
      className={cn(
        'group relative flex flex-col items-start gap-2 overflow-hidden rounded-xl border-2 bg-gradient-to-br to-transparent p-3 text-left transition-all duration-300',
        ativo
          ? `${opcao.corBorda} ${opcao.corGradiente} shadow-lg`
          : `border-border bg-card hover:border-accent/40 ${opcao.corGlow} hover:-translate-y-0.5`,
        disabled && 'cursor-not-allowed opacity-60',
      )}
      style={{
        animation: `force-card-in 500ms cubic-bezier(0.34, 1.56, 0.64, 1) ${index * 80}ms backwards`,
      }}
    >
      {/* Barra decorativa no topo (só quando ativo) */}
      <span
        className={cn(
          'absolute left-0 top-0 h-1 w-full transition-all duration-500',
          opcao.corBadge,
          ativo ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0',
        )}
        style={{ transformOrigin: 'left' }}
      />

      {/* Glow de fundo (radial) */}
      {hovered && !ativo && (
        <span
          className={cn(
            'pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl',
            opcao.corBg,
          )}
        />
      )}

      {/* Header: ícone + check */}
      <div className="flex w-full items-start justify-between">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-all duration-300',
            ativo || hovered ? opcao.corBadge + ' text-white' : `${opcao.corBg} ${opcao.cor}`,
            hovered && 'scale-110',
            ativo && 'shadow-md',
          )}
          style={{
            transform: hovered && !ativo ? 'rotate(-4deg) scale(1.1)' : undefined,
          }}
        >
          <Icone size={18} />
        </div>

        {/* Check animado quando ativo */}
        {ativo && (
          <span
            className={cn(
              'flex h-5 w-5 items-center justify-center rounded-full',
              opcao.corBadge,
            )}
            style={{ animation: 'force-check-in 300ms ease-out' }}
          >
            <CheckCircle2 size={12} className="text-white" />
          </span>
        )}

        {/* Contagem (quando há arquivo, mas não está ativo) */}
        {!ativo && temArquivo && contagem !== undefined && contagem > 0 && (
          <span
            className={cn(
              'rounded-full px-1.5 py-0.5 text-[0.5625rem] font-bold',
              opcao.corBg,
              opcao.cor,
            )}
          >
            {contagem}
          </span>
        )}
      </div>

      {/* Título + descrição */}
      <div className="flex flex-col gap-0.5">
        <span
          className={cn(
            'text-[0.78125rem] font-bold transition-colors',
            ativo ? opcao.cor : 'text-text',
          )}
        >
          {opcao.titulo}
        </span>
        <span className="line-clamp-2 text-[0.625rem] leading-snug text-text-ter">
          {opcao.descricao}
        </span>
      </div>

      {/* Footer: template + estado */}
      <div className="mt-0.5 flex w-full items-center justify-between border-t border-border-sub pt-1.5">
        {template && onVerTemplate ? (
          <span
            onClick={(e) => {
              e.stopPropagation();
              onVerTemplate();
            }}
            className="group/tpl flex items-center gap-1 text-[0.5625rem] font-semibold text-[#217346] transition hover:underline"
          >
            <FileSpreadsheet size={9} />
            Template
            <ArrowRight
              size={8}
              className="transition-transform group-hover/tpl:translate-x-0.5"
            />
          </span>
        ) : (
          <span className="text-[0.5625rem] text-text-ter">—</span>
        )}

        <span
          className={cn(
            'text-[0.53125rem] font-bold uppercase tracking-wider transition',
            ativo ? opcao.cor : 'text-text-ter',
          )}
        >
          {ativo ? 'Selecionado' : hovered ? 'Clique' : ''}
        </span>
      </div>
    </button>
  );
}

/* ============================================================
   SUBCOMPONENTE: HEADER
   ============================================================ */

export function HeaderSeletor({
  tipoSelecionado,
  totalDisponivel,
}: {
  tipoSelecionado: OpcaoTipo;
  totalDisponivel: number;
}) {
  const Icone = tipoSelecionado.icone;

  return (
    <div className="flex items-start justify-between gap-3 pb-3">
      <div className="flex items-start gap-2">
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
            tipoSelecionado.corBg,
            tipoSelecionado.cor,
          )}
        >
          <Sparkles size={15} />
        </div>
        <div>
          <h3 className="text-[0.78125rem] font-bold text-text">
            O que você quer importar?
          </h3>
          <p className="mt-0.5 flex items-center gap-1 text-[0.65625rem] text-text-ter">
            <Icone size={10} className={tipoSelecionado.cor} />
            Selecionado:{' '}
            <strong className={tipoSelecionado.cor}>
              {tipoSelecionado.label}
            </strong>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 rounded-full bg-subcard px-2 py-1 text-[0.5625rem] font-semibold text-text-ter">
        <Zap size={9} className="text-accent" />
        {totalDisponivel} tipos
      </div>
    </div>
  );
}

/* ============================================================
   SUBCOMPONENTE: FOOTER
   ============================================================ */

export function FooterSeletor({
  tipoSelecionado,
  temArquivo,
  contagem,
  disabled,
}: {
  tipoSelecionado: OpcaoTipo;
  temArquivo: boolean;
  contagem?: number;
  disabled?: boolean;
}) {
  const Icone = tipoSelecionado.icone;

  return (
    <div
      className={cn(
        'mt-3 flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors',
        tipoSelecionado.corBorda,
        tipoSelecionado.corGradiente,
        disabled && 'opacity-60',
      )}
      style={{ animation: 'force-footer-in 300ms ease-out' }}
    >
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded',
          tipoSelecionado.corBadge,
        )}
      >
        <Icone size={13} className="text-white" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[0.65625rem] font-semibold text-text">
          {temArquivo && contagem !== undefined
            ? `Pronto para importar ${tipoSelecionado.label.toLowerCase()} (${contagem} linha${contagem !== 1 ? 's' : ''})`
            : `Pronto para importar ${tipoSelecionado.label.toLowerCase()}`}
        </span>
        <span className="truncate text-[0.5625rem] text-text-ter">
          {temArquivo
            ? 'Clique em "Importar" para executar'
            : 'Selecione um arquivo na zona acima'}
        </span>
      </div>

      <Shield size={11} className="shrink-0 text-a" />
    </div>
  );
}
