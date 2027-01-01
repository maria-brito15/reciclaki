// e2e/catador-entrega.spec.ts
import { expect, test, type Page } from '@playwright/test';

const EMAIL_CATADOR = 'fatima.souza@exemplo.com';
const EMAIL_CIDADAO = 'rosana.lima@exemplo.com';
const FOTO_FALSA = 'https://exemplo.public.blob.vercel-storage.com/e2e/comprovante.jpg';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function entrar(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function escolherPontoEMaterial(page: Page) {
  const cartao = page.getByRole('radiogroup').locator('label').first();
  const nomePonto = (await cartao.locator('strong').innerText()).trim();

  await cartao.click();
  await expect(page.getByRole('radio', { name: new RegExp(nomePonto) })).toBeChecked();

  const material = page
    .getByRole('region', { name: 'Materiais aceitos' })
    .getByRole('button')
    .first();
  const nomeMaterial = (await material.innerText()).trim();

  await material.click();
  await expect(material).toHaveAttribute('aria-pressed', 'true');

  return { nomePonto, nomeMaterial };
}

async function anexarFoto(page: Page) {
  await page.route('**/api/upload', (rota) => rota.fulfill({ json: { url: FOTO_FALSA } }));
  await page
    .getByTestId('campo-foto')
    .setInputFiles({ name: 'comprovante.png', mimeType: 'image/png', buffer: PNG });
  await expect(page.getByRole('button', { name: 'Remover' })).toBeVisible();
}

test.describe('entrega do catador', () => {
  test('catador registra entrega com peso fracionado e foto, e vê pontos, saldo e histórico', async ({
    page,
  }) => {
    await entrar(page, EMAIL_CATADOR);
    await page.goto('/catador/entrega');
    await expect(page.getByRole('heading', { name: 'O que você entregou?' })).toBeVisible();

    const { nomePonto, nomeMaterial } = await escolherPontoEMaterial(page);
    const peso = page.getByLabel(nomeMaterial, { exact: true });

    await peso.fill('0,5');
    await expect(page.getByText('Peso total: 0,5 kg')).toBeVisible();

    await anexarFoto(page);
    await page.getByRole('button', { name: 'Registrar entrega' }).click();

    await expect(page.getByRole('heading', { name: 'Entrega registrada!' })).toBeVisible();

    const sucesso = page.getByRole('region', { name: 'Entrega registrada!' });

    await expect(sucesso.getByText(/^\+[\d.]+ pontos$/)).toBeVisible();

    const textoSaldo = await sucesso.getByText(/^Novo saldo: [\d.]+ pts$/).innerText();
    const saldo = Number(textoSaldo.replace(/\D/g, ''));
    const me = await page.request.get('/api/me');

    expect(((await me.json()) as { saldoPontos: number }).saldoPontos).toBe(saldo);

    const recente = page
      .getByRole('complementary')
      .getByRole('article')
      .filter({ hasText: nomePonto })
      .filter({ hasText: `${nomeMaterial}: 0,5 kg` })
      .first();

    await expect(page.getByRole('heading', { name: 'Entregas recentes' })).toBeVisible();
    await expect(recente).toBeVisible();

    await page.getByRole('button', { name: 'Nova entrega' }).click();
    await expect(page.getByRole('heading', { name: 'O que você entregou?' })).toBeVisible();
  });

  test('sem foto, mostra o erro e destaca o comprovante', async ({ page }) => {
    await entrar(page, EMAIL_CATADOR);
    await page.goto('/catador/entrega');

    await escolherPontoEMaterial(page);
    await page.getByRole('button', { name: 'Registrar entrega' }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: 'Adicione a foto do comprovante.' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Entrega registrada!' })).toHaveCount(0);
  });

  test('peso acima de 200 kg é recusado no próprio item', async ({ page }) => {
    await entrar(page, EMAIL_CATADOR);
    await page.goto('/catador/entrega');

    const { nomeMaterial } = await escolherPontoEMaterial(page);

    await page.getByLabel(nomeMaterial, { exact: true }).fill('201');
    await anexarFoto(page);
    await page.getByRole('button', { name: 'Registrar entrega' }).click();

    await expect(page.getByRole('alert').filter({ hasText: 'no máximo 200 kg' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Entrega registrada!' })).toHaveCount(0);
  });

  test('cidadão é redirecionado ao tentar abrir a tela do catador', async ({ page }) => {
    await entrar(page, EMAIL_CIDADAO);
    await page.goto('/catador/entrega');

    await expect(page).toHaveURL(/\/$/);
  });

  test('catador não acessa a área do gestor', async ({ page }) => {
    await entrar(page, EMAIL_CATADOR);
    await page.goto('/gestor/denuncias');
    await expect(page).not.toHaveURL(/\/gestor/);
  });
});
