import {
  BellRing,
  HardDrive,
  Info,
  Layers,
  Plug,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';

export type Aba = 'geral' | 'regras' | 'alertas' | 'constantes' | 'backup' | 'api' | 'sobre';

export type AbaDef = {
  id: Aba;
  label: string;
  icone: typeof Settings;
  descricao: string;
  /** Cor do ícone, fundo do ícone e borda quando a aba está ativa (classes completas, para o Tailwind enxergar). */
  cor: string;
  bg: string;
  borda: string;
};

export const ABAS: AbaDef[] = [
  { id: 'geral', label: 'Geral', icone: Settings, descricao: 'Notificações, atalhos, ações', cor: 'text-accent', bg: 'bg-accent/10', borda: 'border-accent' },
  { id: 'regras', label: 'Regras', icone: SlidersHorizontal, descricao: 'Limites de pneu, prazos, lixeira', cor: 'text-[#8F6D2E]', bg: 'bg-c/10', borda: 'border-c' },
  { id: 'alertas', label: 'Alertas', icone: BellRing, descricao: 'Crie alertas por condições', cor: 'text-d', bg: 'bg-d/10', borda: 'border-d' },
  { id: 'constantes', label: 'Constantes', icone: Layers, descricao: 'Contratos, tipos, marcas', cor: 'text-[#04B2D9]', bg: 'bg-[#04B2D9]/10', borda: 'border-[#04B2D9]' },
  { id: 'backup', label: 'Backup', icone: HardDrive, descricao: 'Exportar, importar, base', cor: 'text-[#8F6D2E]', bg: 'bg-c/10', borda: 'border-c' },
  { id: 'api', label: 'API', icone: Plug, descricao: 'Status, endpoints, logs', cor: 'text-[#376F51]', bg: 'bg-a/10', borda: 'border-a' },
  { id: 'sobre', label: 'Sobre', icone: Info, descricao: 'Versão, tecnologia, changelog', cor: 'text-text-sec', bg: 'bg-subcard', borda: 'border-border' },
];
