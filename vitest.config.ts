// vitest.config.ts
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

dotenv.config();

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // O Next usa `jsx: preserve`; nos testes de componente o esbuild precisa transformar o JSX.
  esbuild: { jsx: 'automatic' },
  test: {
    // Padrão: node. Testes de componente declaram `// @vitest-environment jsdom` no arquivo.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
    testTimeout: 30_000,
    hookTimeout: 120_000,
    fileParallelism: false,
  },
});
