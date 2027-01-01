// e2e/gestor-recolhimento.spec.ts
import dotenv from 'dotenv';
import { expect, test, type Page } from '@playwright/test';

dotenv.config({ path: ['.env.local', '.env'] });

const PONTO = 'Ecoponto do Aglomerado da Serra';
const MATERIAL = 'Papel e papelão';
const ID_PONTO = '665f00000000000000000301';
const ID_PAPEL = '665f00000000000000000201';
const PESO_KG = 5;

async function entrar(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function textoDaOcupacao(page: Page): Promise<string | null> {
  return page
    .getByRole('progressbar', { name: `Ocupação de ${MATERIAL} em ${PONTO}` })
    .first()
    .getAttribute('aria-valuetext');
}

test.beforeAll(async () => {
  const base = process.env.RESTHEART_URL?.replace(/\/+$/, '');

  if (!base) return;

  const banco = process.env.RESTHEART_DATABASE || 'reciclaki';
  const url = `${base}/${encodeURIComponent(banco)}/pontosColeta/${ID_PONTO}`;
  const credenciais = `${process.env.RESTHEART_USERNAME ?? ''}:${process.env.RESTHEART_PASSWORD ?? ''}`;
  const headers = {
    Authorization: `Basic ${Buffer.from(credenciais).toString('base64')}`,
    'Content-Type': 'application/json',
  };

  const resposta = await fetch(url, { headers });

  expect(resposta.ok).toBe(true);

  const ponto = (await resposta.json()) as {
    materiaisAceitos: { tipoMaterialId: string | { $oid: string } }[];
  };
  const posicao = ponto.materiaisAceitos.findIndex((m) => {
    const id = typeof m.tipoMaterialId === 'string' ? m.tipoMaterialId : m.tipoMaterialId.$oid;

    return id === ID_PAPEL;
  });

  expect(posicao).toBeGreaterThanOrEqual(0);

  const patch = await fetch(`${url}?wm=update`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ $inc: { [`materiaisAceitos.${posicao}.acumuladoKg`]: PESO_KG } }),
  });

  expect(patch.ok).toBe(true);
});

test('gestor registra um recolhimento e a ocupação do ponto diminui', async ({ page }) => {
  await entrar(page, 'ana.lopes@slu.exemplo.gov.br');

  await page.goto('/gestor/ocupacao');
  await expect(page.getByRole('heading', { name: 'Ocupação dos pontos' })).toBeVisible();
  await expect(page.getByText(PONTO).first()).toBeVisible();

  const ocupacaoAntes = await textoDaOcupacao(page);

  await page.goto('/gestor/recolhimentos/novo');
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { name: 'Novo recolhimento' })).toBeVisible();
  await page.getByLabel('Ponto de coleta').selectOption({ label: PONTO });
  await page.getByLabel('Organização').selectOption({ index: 1 });
  await page.getByLabel('Material').selectOption({ label: MATERIAL });
  await page.getByLabel('Peso (kg)').fill(String(PESO_KG));
  await expect(page.getByLabel('Peso total calculado')).toHaveText(`${PESO_KG} kg`);
  await page.getByRole('button', { name: 'Registrar recolhimento' }).click();

  await expect(page).toHaveURL(/\/gestor\/recolhimentos$/);
  await expect(
    page.getByText(`Recolhimento de ${PESO_KG} kg registrado em ${PONTO}.`),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recolhimentos' })).toBeVisible();
  await expect(page.getByText('Recolhido pelas organizações')).toBeVisible();
  await expect(page.getByText('Descartado pela população')).toBeVisible();
  await expect(
    page.getByRole('main').getByText(PONTO, { exact: true }).locator('visible=true').first(),
  ).toBeVisible();

  await page.goto('/gestor/ocupacao');
  await expect(page.getByText(PONTO).first()).toBeVisible();
  await expect.poll(() => textoDaOcupacao(page)).not.toBe(ocupacaoAntes);
});

test('formulário mostra erro quando o peso passa do acumulado', async ({ page }) => {
  await entrar(page, 'ana.lopes@slu.exemplo.gov.br');

  await page.goto('/gestor/recolhimentos/novo');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Ponto de coleta').selectOption({ label: PONTO });
  await page.getByLabel('Organização').selectOption({ index: 1 });
  await page.getByLabel('Material').selectOption({ label: MATERIAL });
  await page.getByLabel('Peso (kg)').fill('99999');
  await page.getByRole('button', { name: 'Registrar recolhimento' }).click();

  await expect(page.getByText('Não foi possível registrar o recolhimento')).toBeVisible();
  await expect(page.getByText(/Máximo disponível/)).toBeVisible();
  await expect(page).toHaveURL(/\/gestor\/recolhimentos\/novo/);
});
