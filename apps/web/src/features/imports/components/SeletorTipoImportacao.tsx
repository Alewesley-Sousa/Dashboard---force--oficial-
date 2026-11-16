import {
  FileSpreadsheet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SeletorLista, type OpcaoSeletor } from '@/components/ui/SeletorLista';
import type { TipoImport } from '../hooks/useImportar';
import type { TemplateImportacao } from '../lib/templates';
import { TIPOS_CONFIG } from './seletor-tipo/tipos-config';
import { CardTipoGrid, FooterSeletor, HeaderSeletor } from './seletor-tipo/partes';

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