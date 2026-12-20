/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Testes nunca falam com o banco de verdade, mesmo com .env.local: sem chaves, o app usa o
    // repositório local e a guarda de login deixa passar.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
    projects: [
      {
        extends: true,
        test: {
          name: 'motor',
          // O motor do questionário é feito de funções puras: não precisa de navegador simulado.
          environment: 'node',
          include: ['src/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'telas',
          // Componentes React precisam de um DOM simulado (jsdom).
          environment: 'jsdom',
          include: ['src/**/*.test.tsx'],
          // Os testes de fluxo do wizard clicam dezenas de vezes: 1,3 s sozinhos, mais que 5 s
          // com a suíte toda em paralelo na máquina cheia.
          testTimeout: 20000,
          setupFiles: ['src/test/setup-dom.ts'],
        },
      },
    ],
  },
});
