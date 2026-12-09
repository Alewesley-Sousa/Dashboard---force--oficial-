import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

/** VITE_BASE=/gestao-ativos publica o app sob um subcaminho (padrão: raiz). */
function baseDoApp(valor: string | undefined): string {
  const limpo = (valor ?? '').trim().replace(/^\/+|\/+$/g, '');
  return limpo ? `/${limpo}/` : '/';
}

export default defineConfig(({ mode }) => ({
  base: baseDoApp(loadEnv(mode, __dirname, '').VITE_BASE),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
}));
