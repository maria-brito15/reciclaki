// e2e/catador-alto-contraste.spec.ts — requisitos da tela do catador (fonte, toque e contraste).
import { expect, test } from '@playwright/test';
import { CATADOR, entrar } from './auxiliares';

test('tela do catador: fonte ≥ 18 px e alvos de toque ≥ 48 px', async ({ page }) => {
  await entrar(page, CATADOR);
  await page.goto('/catador/entrega');

  await expect(page.getByRole('heading', { name: 'O que você entregou?' })).toBeVisible();

  const fonte = await page.locator('.rk-catador').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));

  expect(fonte).toBeGreaterThanOrEqual(18);

  await page.getByRole('radiogroup').locator('label').first().click();
  await page.getByRole('region', { name: 'Materiais aceitos' }).getByRole('button').first().click();

  const alvos = [
    page.getByRole('button', { name: 'Registrar entrega' }),
    page.getByRole('button', { name: /^Diminuir peso/ }),
    page.getByRole('button', { name: /^Aumentar peso/ }),
    page.getByRole('region', { name: 'Materiais aceitos' }).getByRole('button').first(),
  ];

  for (const alvo of alvos) {
    const caixa = await alvo.first().boundingBox();

    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(48);
    expect(caixa?.width ?? 0).toBeGreaterThanOrEqual(48);
  }
});

test('a foto do comprovante oferece câmera e galeria e é obrigatória', async ({ page }) => {
  await entrar(page, CATADOR);
  await page.goto('/catador/entrega');

  await expect(page.getByTestId('campo-foto-camera')).toHaveAttribute('capture', 'environment');
  await expect(page.getByTestId('campo-foto')).not.toHaveAttribute('capture');

  await page.getByRole('button', { name: 'Registrar entrega' }).click();
  await expect(page.getByText('Escolha o ponto de entrega.')).toBeVisible();
  await expect(page.getByText('Adicione a foto do comprovante.')).toBeVisible();
});
