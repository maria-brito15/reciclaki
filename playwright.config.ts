// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

// Os specs usam SEED_SENHA; carregar aqui evita depender de qual spec roda primeiro.
dotenv.config({ path: ['.env.local', '.env'] });

const PORTA = 3000;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  // A primeira visita a uma rota no `next dev` compila sob demanda e estoura os 5 s padrão.
  expect: { timeout: 15_000 },
  timeout: 60_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORTA}`,
    trace: 'on-first-retry',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  // Servidor de produção: sem compilação sob demanda, o que deixa os testes estáveis.
  // Rode `pnpm seed:reset` antes da rodada (os testes de service apagam o seed).
  webServer: {
    command: 'pnpm build && pnpm start',
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
