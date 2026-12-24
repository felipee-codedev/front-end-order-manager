import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Endereço do back end local. Não é segredo e não vai para o navegador.
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8000';
const proxy = { '/api': { target: apiTarget } };

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
