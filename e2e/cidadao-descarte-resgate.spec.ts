// e2e/cidadao-descarte-resgate.spec.ts
import { expect, test, type Page } from '@playwright/test';

async function entrar(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

// O servidor recusa resgate idêntico em até 10 s (RESGATE_DUPLICADO). Como os projetos desktop e
// mobile rodam em sequência com o mesmo usuário, espera a janela passar antes de resgatar.
async function aguardarJanelaDeDuplicidade(page: Page) {
  const resposta = await page.request.get('/api/resgates/meus');
  const resgates = (await resposta.json()) as { dataHora: string }[];
  const ultimo = Math.max(0, ...resgates.map((r) => Date.parse(r.dataHora)));
  const espera = ultimo + 10_500 - Date.now();

  if (espera > 0) await page.waitForTimeout(espera);
}

test('cidadão registra um descarte, ganha pontos e resgata uma recompensa', async ({ page }) => {
  await entrar(page, 'rosana.lima@exemplo.com');
  await aguardarJanelaDeDuplicidade(page);

  await page.goto('/descartes/novo');
  await page.getByLabel('Ponto de coleta').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.getByLabel('Material').selectOption({ label: 'Papel e papelão' });
  await page.getByLabel('Peso (kg)').fill('12');
  await page.getByRole('button', { name: 'Continuar' }).click();

  await expect(
    page.getByRole('region', { name: 'Revisão do descarte' }).getByText('(estimativa)'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Registrar descarte' }).click();
  // Espera o resultado do servidor: navegar antes cancelaria o envio em andamento.
  await expect(page.getByRole('heading', { name: 'Descarte registrado!' })).toBeVisible();
  await expect(page.getByText(/Você ganhou 24 pontos/)).toBeVisible();

  await page.goto('/recompensas');
  await expect(page.getByRole('heading', { name: 'Recompensas', level: 1 })).toBeVisible();

  await page
    .getByRole('button', { name: /^resgatar/i, disabled: false })
    .first()
    .click();

  const confirmacao = page.getByRole('dialog', { name: 'Confirmar resgate' });

  await expect(confirmacao.getByText('Saldo após o resgate')).toBeVisible();
  await confirmacao.getByRole('button', { name: 'Confirmar resgate' }).click();

  await expect(page).toHaveURL(/\/resgates\/RES-\d{4}-\d{5}/);
  await expect(page.getByRole('heading', { name: 'Comprovante de resgate' })).toBeVisible();
  await expect(page.getByText(/RES-\d{4}-\d{5}/).first()).toBeVisible();
  await expect(page.getByText('Disponível', { exact: true })).toBeVisible();
});

test('visitante vê o catálogo de recompensas e é convidado a entrar', async ({ page }) => {
  await page.goto('/recompensas');

  await expect(page.getByRole('heading', { name: 'Recompensas', level: 1 })).toBeVisible();
  await expect(page.getByText(/^Custa [\d.,]+ pontos?$/).first()).toBeVisible();
  await expect(page.getByText(/^Válida até/).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar para resgatar' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /^resgatar/i })).toHaveCount(0);
});
