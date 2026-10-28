import { create } from 'zustand';

const CHAVE = 'force:tema';
type Tema = 'claro' | 'escuro';

function temaInicial(): Tema {
  const salvo = localStorage.getItem(CHAVE) as Tema | null;
  if (salvo) return salvo;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

function aplicar(tema: Tema) {
  if (tema === 'escuro') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
}

type ThemeState = {
  tema: Tema;
  alternar: () => void;
  setTema: (t: Tema) => void;
};

export const useThemeStore = create<ThemeState>((set, get) => ({
  tema: temaInicial(),

  alternar: () => {
    const novo = get().tema === 'claro' ? 'escuro' : 'claro';
    localStorage.setItem(CHAVE, novo);
    aplicar(novo);
    set({ tema: novo });
  },

  setTema: (t) => {
    localStorage.setItem(CHAVE, t);
    aplicar(t);
    set({ tema: t });
  },
}));

// Aplica no boot
aplicar(useThemeStore.getState().tema);