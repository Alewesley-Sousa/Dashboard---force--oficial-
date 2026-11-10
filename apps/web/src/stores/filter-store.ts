import { create } from 'zustand';

import type { Classe } from '@force/shared';
export type { Classe };

export type Filtros = {
  contrato: string;
  classe: 'todas' | Classe;
  focoId: string | null;
};

export type Selecionado = { id: string; tipo: 'ativo' | 'subativo' } | null;

type FilterState = Filtros & {
  selecionado: Selecionado;
  setContrato: (contrato: string) => void;
  setClasse: (classe: 'todas' | Classe) => void;
  setFoco: (id: string | null) => void;
  setSelecionado: (v: Selecionado) => void;
  limpar: () => void;
  sairDoFoco: () => void;
};

export const useFilterStore = create<FilterState>((set) => ({
  contrato: 'todos',
  classe: 'todas',
  focoId: null,
  selecionado: null,

  setContrato: (contrato) => set({ contrato, focoId: null }),
  setClasse: (classe) => set({ classe, focoId: null }),
  setFoco: (focoId) => set({ focoId }),
  setSelecionado: (selecionado) => set({ selecionado }),

  limpar: () => set({ contrato: 'todos', classe: 'todas', focoId: null, selecionado: null }),
  sairDoFoco: () => set({ focoId: null, selecionado: null }),
}));