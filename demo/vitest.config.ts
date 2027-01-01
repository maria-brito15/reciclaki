import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['demo/testes-banco.ts'],
    env: {
      RESTHEART_URL: 'http://localhost:8080',
      RESTHEART_USERNAME: 'demo',
      RESTHEART_PASSWORD: 'demo',
      RESTHEART_DATABASE: 'demonstracao_test',
      JWT_SECRET: 'segredo-so-para-os-testes-da-demonstracao',
      BLOB_READ_WRITE_TOKEN: 'token-de-teste',
      SEED_SENHA: 'senha-de-teste',
    },
  },
});
