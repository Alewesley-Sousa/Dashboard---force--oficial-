import { Package, Radio, Armchair, Monitor, Wifi, Battery, Cog, Box } from 'lucide-react';
import { type Classe } from '@/lib/classes-config';

export type SubAtivo = {
  id: number;
  codigo: string;
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  status: string | null;
  classe: Classe;
  disponivel: boolean;
  observacoes: string | null;
};

export type RespostaLista = {
  items: SubAtivo[];
  total: number;
  page: number;
  pageSize: number;
};

export type ViewMode = 'lista' | 'grid';

export type Ordem = 'codigo' | 'classe' | 'disponibilidade';

export function iconePorTipo(tipo: string | null) {
  const t = (tipo ?? '').toLowerCase();
  if (t.includes('rádio') || t.includes('radio')) return Radio;
  if (t.includes('cadeira') || t.includes('assento') || t.includes('banqueta') || t.includes('sofá') || t.includes('sofa')) return Armchair;
  if (t.includes('monitor') || t.includes('tv') || t.includes('cpu') || t.includes('notebook') || t.includes('impressora') || t.includes('scanner') || t.includes('teclado') || t.includes('mouse')) return Monitor;
  if (t.includes('câmera') || t.includes('camera') || t.includes('starlink') || t.includes('antena')) return Wifi;
  if (t.includes('bateria') || t.includes('nobreak') || t.includes('fonte') || t.includes('extensão')) return Battery;
  if (t.includes('gerador') || t.includes('ar condicionado') || t.includes('central de ar')) return Cog;
  if (t.includes('cone') || t.includes('placa') || t.includes('extintor') || t.includes('toldo') || t.includes('lona')) return Box;
  return Package;
}
