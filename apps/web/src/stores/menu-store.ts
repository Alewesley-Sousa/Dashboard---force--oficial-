import { create } from 'zustand';

/** Gaveta de navegação (só existe abaixo do breakpoint `lg`). */
type MenuState = {
  aberto: boolean;
  abrir: () => void;
  fechar: () => void;
  alternar: () => void;
};

export const useMenuStore = create<MenuState>((set) => ({
  aberto: false,
  abrir: () => set({ aberto: true }),
  fechar: () => set({ aberto: false }),
  alternar: () => set((s) => ({ aberto: !s.aberto })),
}));
