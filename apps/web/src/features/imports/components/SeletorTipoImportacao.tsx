import { useState } from 'react';
import {
  Layers,
  Package,
  Box,
  CircleDot,
  FileText,
  CheckCircle2,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  Zap,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SeletorLista, type OpcaoSeletor } from '@/components/ui/SeletorLista';
import type { TipoImport } from '../hooks/useImportar';
import type { TemplateImportacao } from '../lib/templates';

/* ============================================================
   TIPOS
   ============================================================ */

type OpcaoTipo = {
  id: TipoImport;
  label: string;
  titulo: string;
  descricao: string;
  icone: typeof Layers;
  cor: string;
  corBg: string;
  corBorda: string;
  corAnel: string;
  corBadge: string;
  corGradiente: string;
  corGlow: string;
  templateId: string;
};

type Props = {
  tipo: TipoImport;
  onChange: (tipo: TipoImport) => void;
  disabled?: boolean;
  onVerTemplate?: (template: TemplateImportacao) => void;
  templates: TemplateImportacao[];
  temArquivo: boolean;
  contagens?: Partial<Record<TipoImport, number>>;
};

/* ============================================================
   CONFIGURAÇÃO
   ============================================================ */

const TIPOS_CONFIG: OpcaoTipo[] = [
  {
    id: 'tudo',
    label: 'Tudo',
    titulo: 'Importar tudo',
    descricao:
      'Todas as abas de uma vez: ativos, sub-ativos, pneus e eventos.',
    icone: Layers,
    cor: 'text-accent',
    corBg: 'bg-accent/10',
    corBorda: 'border-accent',
    corAnel: 'ring-accent/25',
    corBadge: 'bg-accent',
    corGradiente: 'from-accent/[0.08]',
    corGlow: 'hover:shadow-[0_0_0_4px_rgba(4,75,217,0.12),0_8px_24px_rgba(4,75,217,0.2)]',
    templateId: 'ativos',
  },
  {
    id: 'ativos',
    label: 'Ativos',
    titulo: 'Ativos',
    descricao: 'Veículos, carretas e equipamentos principais.',
    icone: Package,
    cor: 'text-accent',
    corBg: 'bg-accent/10',
    corBorda: 'border-accent',
    corAnel: 'ring-accent/25',
    corBadge: 'bg-accent',
    corGradiente: 'from-accent/[0.08]',
    corGlow: 'hover:shadow-[0_0_0_4px_rgba(4,75,217,0.12),0_8px_24px_rgba(4,75,217,0.2)]',
    templateId: 'ativos',
  },
  {
    id: 'sub-ativos',
    label: 'Sub-ativos',
    titulo: 'Sub-ativos',
    descricao: 'Componentes vinculados: rádios, cadeiras, eletrônicos.',
    icone: Box,
    cor: 'text-[#04B2D9]',
    corBg: 'bg-[#04B2D9]/10',
    corBorda: 'border-[#04B2D9]',
    corAnel: 'ring-[#04B2D9]/25',
    corBadge: 'bg-[#04B2D9]',
    corGradiente: 'from-[#04B2D9]/[0.08]',
    corGlow: 'hover:shadow-[0_0_0_4px_rgba(4,178,217,0.12),0_8px_24px_rgba(4,178,217,0.2)]',
    templateId: 'sub-ativos',
  },
  {
    id: 'pneus',
    label: 'Pneus',
    titulo: 'Pneus',
    descricao: 'Por eixo e lado, com DOT, sulco e instalação.',
    icone: CircleDot,
    cor: 'text-[#B89040]',
    corBg: 'bg-c/10',
    corBorda: 'border-[#B89040]',
    corAnel: 'ring-c/25',
    corBadge: 'bg-[#B89040]',
    corGradiente: 'from-c/[0.08]',
    corGlow: 'hover:shadow-[0_0_0_4px_rgba(184,144,64,0.12),0_8px_24px_rgba(184,144,64,0.2)]',
    templateId: 'pneus',
  },
  {
    id: 'eventos',
    label: 'Eventos',
    titulo: 'Eventos',
    descricao: 'Manutenções, vistorias, avarias e movimentações.',
    icone: FileText,
    cor: 'text-[#8F6D2E]',
    corBg: 'bg-c/10',
    corBorda: 'border-[#8F6D2E]',
    corAnel: 'ring-c/25',
    corBadge: 'bg-[#8F6D2E]',
    corGradiente: 'from-c/[0.08]',
    corGlow: 'hover:shadow-[0_0_0_4px_rgba(143,109,46,0.12),0_8px_24px_rgba(143,109,46,0.2)]',
    templateId: 'eventos',
  },
];

/* ============================================================
   SUBCOMPONENTE: CARD DE TIPO (grid 3 colunas)
   ============================================================ */

function CardTipoGrid({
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

function HeaderSeletor({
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

function FooterSeletor({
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

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function SeletorTipoImportacao({
  tipo,
  onChange,
  disabled,
  onVerTemplate,
  templates,
  temArquivo,
  contagens,
}: Props) {
  const tipoSelecionado =
    TIPOS_CONFIG.find((t) => t.id === tipo) ?? TIPOS_CONFIG[0];
  const templateAtual = templates.find((t) => t.id === tipoSelecionado.templateId);
  const opcoesSeletor: OpcaoSeletor<TipoImport>[] = TIPOS_CONFIG.map((o) => ({
    id: o.id,
    label: o.titulo,
    descricao: o.descricao,
    icone: o.icone,
    cor: o.cor,
    bg: o.corBg,
    borda: o.corBorda,
    selo:
      temArquivo && contagens?.[o.id]
        ? (
          <span className={cn('rounded-full px-1.5 py-0.5 text-[0.5625rem] font-bold', o.corBg, o.cor)}>
            {contagens[o.id]}
          </span>
        )
        : undefined,
  }));

  return (
    <div className="flex flex-col">
      <HeaderSeletor
        tipoSelecionado={tipoSelecionado}
        totalDisponivel={TIPOS_CONFIG.length}
      />

      {/* Abaixo de lg: seletor compacto + atalho para o template do tipo escolhido */}
      <div className="flex flex-col gap-2 lg:hidden">
        <SeletorLista
          opcoes={opcoesSeletor}
          valor={tipo}
          onChange={onChange}
          ariaLabel="O que importar"
          disabled={disabled}
        />
        {templateAtual && onVerTemplate && (
          <button
            type="button"
            onClick={() => onVerTemplate(templateAtual)}
            className="flex min-h-10 w-fit items-center gap-1.5 rounded-md border border-border px-3 text-[0.6875rem] font-semibold text-[#217346] transition hover:bg-hover"
          >
            <FileSpreadsheet size={12} />
            Ver template
          </button>
        )}
      </div>

      {/* A partir de lg: grade de cards */}
      <div className="hidden grid-cols-3 gap-2.5 lg:grid">
        {TIPOS_CONFIG.map((opcao, index) => {
          const template = templates.find((t) => t.id === opcao.templateId);
          return (
            <CardTipoGrid
              key={opcao.id}
              opcao={opcao}
              ativo={tipo === opcao.id}
              onClick={() => onChange(opcao.id)}
              onVerTemplate={
                template && onVerTemplate
                  ? () => onVerTemplate(template)
                  : undefined
              }
              template={template}
              disabled={disabled}
              temArquivo={temArquivo}
              contagem={contagens?.[opcao.id]}
              index={index}
            />
          );
        })}
      </div>

      <FooterSeletor
        tipoSelecionado={tipoSelecionado}
        temArquivo={temArquivo}
        contagem={contagens?.[tipo]}
        disabled={disabled}
      />

      <style>{`
        @keyframes force-card-in {
          0% {
            opacity: 0;
            transform: translateY(12px) scale(0.95);
          }
          60% {
            opacity: 1;
            transform: translateY(-2px) scale(1.02);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes force-check-in {
          0% {
            opacity: 0;
            transform: scale(0.3) rotate(-45deg);
          }
          60% {
            opacity: 1;
            transform: scale(1.2) rotate(5deg);
          }
          100% {
            opacity: 1;
            transform: scale(1) rotate(0);
          }
        }

        @keyframes force-footer-in {
          0% {
            opacity: 0;
            transform: translateY(4px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}