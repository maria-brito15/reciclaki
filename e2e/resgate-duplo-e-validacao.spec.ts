// e2e/resgate-duplo-e-validacao.spec.ts
import { expect, test, type Browser } from '@playwright/test';
import {
  CIDADAO,
  GESTOR,
  aguardarJanelaDeDuplicidade,
  autenticar,
  entrar,
  garantirSaldo,
} from './auxiliares';

async function totalDeResgates(request: import('@playwright/test').APIRequestContext) {
  return ((await (await request.get('/api/resgates/meus')).json()) as unknown[]).length;
}

async function paginaDoGestor(browser: Browser, baseURL: string | undefined) {
  const contexto = await browser.newContext({ baseURL });
  const pagina = await contexto.newPage();

  await entrar(pagina, GESTOR);

  return { contexto, pagina };
}

test('clique duplo em "Confirmar resgate" cria um único resgate', async ({ page }) => {
  await autenticar(page.request, CIDADAO);
  await garantirSaldo(page.request);
  await aguardarJanelaDeDuplicidade(page.request);

  const antes = await totalDeResgates(page.request);

  await entrar(page, CIDADAO);
  await page.goto('/recompensas');
  await page
    .getByRole('button', { name: /^resgatar/i, disabled: false })
    .first()
    .click();

  const confirmacao = page.getByRole('dialog', { name: 'Confirmar resgate' });

  await confirmacao.getByRole('button', { name: 'Confirmar resgate' }).dblclick();

  await expect(page).toHaveURL(/\/resgates\/RES-\d{4}-\d{5}/);
  await expect.poll(() => totalDeResgates(page.request)).toBe(antes + 1);
});

test('resgate recusado por saldo insuficiente explica quanto falta', async ({ page }) => {
  await entrar(page, CIDADAO);
  await page.goto('/recompensas');

  const me = (await (await page.request.get('/api/me')).json()) as { saldoPontos: number };

  test.skip(me.saldoPontos >= 15, 'a conta já tem saldo suficiente neste estado do banco');

  await expect(page.getByRole('button', { name: /^resgatar/i }).first()).toBeDisabled();
  await expect(page.getByText(/Faltam [\d.]+ pontos? para resgatar/).first()).toBeVisible();
});

test('gestor valida o código do resgate; usar de novo é recusado sem afirmar sucesso', async ({
  page,
  browser,
  baseURL,
}) => {
  await autenticar(page.request, CIDADAO);
  await garantirSaldo(page.request);
  await aguardarJanelaDeDuplicidade(page.request);

  const recompensas = (await (await page.request.get('/api/recompensas')).json()) as {
    id: string;
    vencida: boolean;
  }[];
  const criado = await page.request.post('/api/resgates', {
    data: { recompensaId: recompensas.find((r) => !r.vencida)!.id },
  });

  expect(criado.status()).toBe(201);

  const { resgate } = (await criado.json()) as { resgate: { codigo: string } };
  const { contexto, pagina } = await paginaDoGestor(browser, baseURL);

  try {
    await pagina.goto('/gestor/resgates');
    await pagina.getByLabel('Código do resgate').fill(resgate.codigo);
    await pagina.getByRole('button', { name: 'Consultar' }).click();
    await expect(pagina.getByRole('heading', { name: 'Resgate encontrado' })).toBeVisible();
    await expect(pagina.getByText('Disponível', { exact: true })).toBeVisible();

    await pagina.getByRole('button', { name: 'Marcar como utilizado' }).click();
    await expect(pagina.getByRole('heading', { name: 'Resgate validado' })).toBeVisible();
    await expect(pagina.getByText('Utilizado', { exact: true })).toBeVisible();
    await expect(pagina.getByRole('button', { name: 'Cancelar' })).toHaveCount(0);

    // Outra consulta ao mesmo código mostra que ele já foi usado.
    await pagina.reload();
    await pagina.getByLabel('Código do resgate').fill(resgate.codigo);
    await pagina.getByRole('button', { name: 'Consultar' }).click();
    await expect(pagina.getByText('Este resgate já foi utilizado.')).toBeVisible();
    await expect(pagina.getByRole('button', { name: 'Marcar como utilizado' })).toHaveCount(0);
  } finally {
    await contexto.close();
  }
});
