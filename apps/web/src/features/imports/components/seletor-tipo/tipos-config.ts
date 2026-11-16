import {
  Layers,
  Package,
  Box,
  CircleDot,
  FileText,
} from 'lucide-react';
import type { TipoImport } from '../../hooks/useImportar';

/* ============================================================
   TIPOS
   ============================================================ */

export type OpcaoTipo = {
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

/* ============================================================
   CONFIGURAÇÃO
   ============================================================ */

export const TIPOS_CONFIG: OpcaoTipo[] = [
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
