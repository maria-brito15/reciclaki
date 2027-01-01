// e2e/auxiliares.ts — funções compartilhadas pelos specs novos.
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

export const CIDADAO = 'rosana.lima@exemplo.com';
export const CATADOR = 'fatima.souza@exemplo.com';
export const GESTOR = 'ana.lopes@slu.exemplo.gov.br';

export async function entrar(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

export async function autenticar(request: APIRequestContext, email: string) {
  const resposta = await request.post('/api/auth/login', {
    data: { email, senha: process.env.SEED_SENHA ?? '' },
  });

  expect(resposta.ok()).toBe(true);
}

/** O servidor recusa resgate idêntico em até 10 s; espera a janela passar. */
export async function aguardarJanelaDeDuplicidade(request: APIRequestContext) {
  const resposta = await request.get('/api/resgates/meus');
  const resgates = (await resposta.json()) as { dataHora: string }[];
  const ultimo = Math.max(0, ...resgates.map((r) => Date.parse(r.dataHora)));
  const espera = ultimo + 10_500 - Date.now();

  if (espera > 0) await new Promise((resolve) => setTimeout(resolve, espera));
}

/** Garante saldo para resgatar: registra um descarte pela API (como o cidadão faria). */
export async function garantirSaldo(request: APIRequestContext, minimo = 15) {
  const eu = (await (await request.get('/api/me')).json()) as { saldoPontos: number };

  if (eu.saldoPontos >= minimo) return;

  const pontos = (await (await request.get('/api/pontos?situacao=ATIVO')).json()) as {
    id: string;
    materiaisAceitos: { tipoMaterialId: string }[];
  }[];
  const ponto = pontos[0];
  const resposta = await request.post('/api/descartes', {
    data: {
      pontoColetaId: ponto.id,
      itens: [{ tipoMaterialId: ponto.materiaisAceitos[0].tipoMaterialId, pesoKg: 20 }],
    },
  });

  expect(resposta.status()).toBe(201);
}
