// e2e/gestor-denuncias.spec.ts
import dotenv from 'dotenv';
import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';

dotenv.config({ path: ['.env.local', '.env'] });

const GESTOR = 'ana.lopes@slu.exemplo.gov.br';
const CIDADAO = 'rosana.lima@exemplo.com';
const FOTO = 'https://exemplo.public.blob.vercel-storage.com/e2e/ocorrencia.jpg';
const FOTO_COMPROVACAO = 'https://exemplo.public.blob.vercel-storage.com/e2e/comprovacao.jpg';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

interface DenunciaCriada {
  id: string;
  protocolo: string;
}

async function entrar(page: Page, email: string) {
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(process.env.SEED_SENHA ?? '');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/entrar/);
}

async function autenticar(request: APIRequestContext, email: string) {
  const resposta = await request.post('/api/auth/login', {
    data: { email, senha: process.env.SEED_SENHA ?? '' },
  });

  expect(resposta.ok()).toBe(true);
}

async function criarDenuncia(request: APIRequestContext, descricao: string) {
  const resposta = await request.post('/api/denuncias', {
    data: { localizacao: [-43.9345, -19.9167], fotoUrl: FOTO, descricao },
  });

  expect(resposta.status()).toBe(201);

  return (await resposta.json()) as DenunciaCriada;
}

async function avancarPelaApi(
  request: APIRequestContext,
  id: string,
  situacao: string,
  fotoUrl?: string,
) {
  const resposta = await request.patch(`/api/gestor/denuncias/${id}`, {
    data: { situacao, ...(fotoUrl ? { fotoUrl } : {}) },
  });

  expect(resposta.ok()).toBe(true);
}

async function simularImagens(page: Page) {
  await page.route('**/exemplo.public.blob.vercel-storage.com/**', (rota) =>
    rota.fulfill({ body: PNG, contentType: 'image/png' }),
  );
}

const linhas = (page: Page) => page.locator('[data-testid="linha-denuncia"]:visible');
const linhaDoTempo = (page: Page) => page.getByRole('list', { name: 'Linha do tempo da denúncia' });

test.beforeEach(async ({ page, request }) => {
  await simularImagens(page);
  await autenticar(request, CIDADAO);
  await entrar(page, GESTOR);
});

test('lista as denúncias e filtra por situação, refletindo o filtro na URL', async ({
  page,
  request,
}) => {
  const { protocolo } = await criarDenuncia(request, 'Entulho acumulado na calçada (lista).');

  await page.goto('/gestor/denuncias');
  await expect(page.getByRole('heading', { name: 'Gestão de denúncias' })).toBeVisible();
  await expect(page.getByRole('link', { name: protocolo }).first()).toBeVisible();

  await page.getByLabel('Situação').selectOption({ label: 'Recebida' });
  await expect(page).toHaveURL(/situacao=RECEBIDA/);
  await expect(page.getByRole('link', { name: protocolo }).first()).toBeVisible();

  await expect(linhas(page).filter({ hasNotText: 'Recebida' })).toHaveCount(0);
  await expect(linhas(page).first()).toContainText('Recebida');

  await page.getByLabel('Situação').selectOption({ label: 'Todas' });
  await expect(page).not.toHaveURL(/situacao=/);
});

test('pagina a lista quando há mais itens que o limite', async ({ page, request }) => {
  for (let i = 0; i < 11; i++) await criarDenuncia(request, `Denúncia para paginação número ${i}.`);

  await page.goto('/gestor/denuncias');
  await expect(linhas(page)).toHaveCount(10);
  await expect(page.getByRole('button', { name: 'Anterior' })).toBeDisabled();
  await expect(page.getByTestId('pagina-atual')).toContainText('Página 1 de');

  await page.getByRole('button', { name: 'Próxima' }).click();
  await expect(page).toHaveURL(/pagina=2/);
  await expect(page.getByTestId('pagina-atual')).toContainText('Página 2 de');
  await expect(page.getByRole('button', { name: 'Anterior' })).toBeEnabled();

  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page.getByTestId('pagina-atual')).toContainText('Página 1 de');
});

test('o detalhe mostra protocolo, descrição, mapa, foto, situação e linha do tempo', async ({
  page,
  request,
}) => {
  const descricao = 'Móveis velhos descartados na esquina (detalhe).';
  const { protocolo } = await criarDenuncia(request, descricao);

  await page.goto('/gestor/denuncias');
  await page.getByRole('link', { name: protocolo }).first().click();

  await expect(page).toHaveURL(/\/gestor\/denuncias\/[a-f\d]{24}/);
  await expect(page.getByRole('heading', { name: `Denúncia ${protocolo}` })).toBeVisible();
  await expect(page.getByText(descricao)).toBeVisible();
  await expect(page.getByTestId('situacao-atual')).toHaveText('Recebida');
  await expect(page.getByRole('img', { name: 'Foto da ocorrência' })).toBeVisible();
  await expect(
    page.getByRole('region', { name: `Localização da denúncia ${protocolo}` }),
  ).toBeVisible();
  await expect(page.getByTestId('coordenadas')).toContainText('-19.91670, -43.93450');
  await expect(linhaDoTempo(page).getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('Denunciante:')).toBeVisible();

  await page.getByRole('link', { name: 'Voltar para a lista' }).click();
  await expect(page).toHaveURL(/\/gestor\/denuncias$/);
});

test('avança RECEBIDA → ENCAMINHADA_REGIONAL → EQUIPE_DESIGNADA sem recarregar a página', async ({
  page,
  request,
}) => {
  const { id } = await criarDenuncia(request, 'Lixo espalhado em terreno baldio (avanço).');

  await page.goto(`/gestor/denuncias/${id}`);
  await expect(page.getByTestId('situacao-atual')).toHaveText('Recebida');

  await page.evaluate(() => {
    (window as unknown as { marcaSpa: boolean }).marcaSpa = true;
  });

  await page.getByRole('button', { name: 'Avançar para Encaminhada à regional' }).click();
  await expect(page.getByText('Denúncia atualizada para Encaminhada à regional.')).toBeVisible();
  await expect(page.getByTestId('situacao-atual')).toHaveText('Encaminhada à regional');
  await expect(linhaDoTempo(page).getByRole('listitem')).toHaveCount(2);

  await page.getByRole('button', { name: 'Avançar para Equipe designada' }).click();
  await expect(page.getByTestId('situacao-atual')).toHaveText('Equipe designada');
  await expect(linhaDoTempo(page).getByRole('listitem')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Avançar para Resolvida' })).toBeVisible();

  const semRecarregar = await page.evaluate(
    () => (window as unknown as { marcaSpa?: boolean }).marcaSpa === true,
  );

  expect(semRecarregar).toBe(true);
});

test('resolver exige foto: confirmar fica desabilitado sem foto e o botão some depois', async ({
  page,
  request,
}) => {
  const { id } = await criarDenuncia(request, 'Caçamba transbordando na avenida (resolver).');

  await avancarPelaApi(page.request, id, 'ENCAMINHADA_REGIONAL');
  await avancarPelaApi(page.request, id, 'EQUIPE_DESIGNADA');

  await page.route('**/api/upload', (rota) => rota.fulfill({ json: { url: FOTO_COMPROVACAO } }));

  await page.goto(`/gestor/denuncias/${id}`);
  await page.getByRole('button', { name: 'Avançar para Resolvida' }).click();

  const confirmar = page.getByRole('button', { name: 'Confirmar resolução' });

  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(confirmar).toBeDisabled();
  await expect(
    page.getByText('A foto de comprovação é obrigatória para resolver a denúncia'),
  ).toBeVisible();

  await page
    .getByTestId('campo-foto')
    .setInputFiles({ name: 'comprovacao.png', mimeType: 'image/png', buffer: PNG });
  await expect(confirmar).toBeEnabled();
  await confirmar.click();

  await expect(page.getByTestId('situacao-atual')).toHaveText('Resolvida');
  await expect(page.getByText('Denúncia resolvida')).toBeVisible();
  await expect(page.getByTestId('botao-avancar')).toHaveCount(0);
  await expect(
    linhaDoTempo(page).getByRole('img', { name: 'Foto da etapa Resolvida' }),
  ).toBeVisible();
});

test('denúncia resolvida continua na lista (sem filtro e filtrada) e pode ser aberta', async ({
  page,
  request,
}) => {
  const { id, protocolo } = await criarDenuncia(request, 'Resíduos de obra na praça (resolvida).');

  await avancarPelaApi(page.request, id, 'ENCAMINHADA_REGIONAL');
  await avancarPelaApi(page.request, id, 'EQUIPE_DESIGNADA');
  await avancarPelaApi(page.request, id, 'RESOLVIDA', FOTO_COMPROVACAO);

  await page.goto('/gestor/denuncias');
  await expect(page.getByRole('link', { name: protocolo }).first()).toBeVisible();

  await page.goto('/gestor/denuncias?situacao=RESOLVIDA');
  await expect(page.getByLabel('Situação')).toHaveValue('RESOLVIDA');
  await expect(page.getByRole('link', { name: protocolo }).first()).toBeVisible();

  await page.getByRole('link', { name: protocolo }).first().click();
  await expect(page.getByTestId('situacao-atual')).toHaveText('Resolvida');
  await expect(page.getByRole('link', { name: 'Voltar para a lista' })).toHaveAttribute(
    'href',
    '/gestor/denuncias?situacao=RESOLVIDA',
  );
});

test('409: avançar uma denúncia já avançada por outra pessoa mostra o conflito e recarrega', async ({
  page,
  request,
  browser,
}: {
  page: Page;
  request: APIRequestContext;
  browser: Browser;
}) => {
  const { id } = await criarDenuncia(request, 'Descarte irregular perto da escola (conflito).');
  const outroContexto = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const outra = await outroContexto.newPage();

  try {
    await entrar(outra, GESTOR);
    await page.goto(`/gestor/denuncias/${id}`);
    await outra.goto(`/gestor/denuncias/${id}`);
    await expect(page.getByTestId('situacao-atual')).toHaveText('Recebida');
    await expect(outra.getByTestId('situacao-atual')).toHaveText('Recebida');

    await outra.getByRole('button', { name: 'Avançar para Encaminhada à regional' }).click();
    await expect(outra.getByTestId('situacao-atual')).toHaveText('Encaminhada à regional');

    await page.getByRole('button', { name: 'Avançar para Encaminhada à regional' }).click();
    await expect(page.getByTestId('erro-avanco')).toContainText(
      'Esta denúncia já foi atualizada por outra pessoa. A situação exibida foi recarregada.',
    );
    await expect(page.getByTestId('situacao-atual')).toHaveText('Encaminhada à regional');
    await expect(page.getByRole('button', { name: 'Avançar para Equipe designada' })).toBeVisible();
  } finally {
    await outroContexto.close();
  }
});

test('cidadão não acessa a área do gestor (middleware redireciona)', async ({ browser }) => {
  const contexto = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const pagina = await contexto.newPage();

  try {
    await entrar(pagina, CIDADAO);
    await pagina.goto('/gestor/denuncias');
    await expect(pagina).not.toHaveURL(/\/gestor/);
  } finally {
    await contexto.close();
  }
});

test('403 da API na lista mostra a mensagem de acesso restrito a gestores', async ({ page }) => {
  await page.route(/\/api\/gestor\/denuncias(\?.*)?$/, (rota) =>
    rota.fulfill({
      status: 403,
      json: { erro: { codigo: 'PERFIL_NAO_PERMITIDO', mensagem: 'Seu perfil não pode.' } },
    }),
  );

  await page.goto('/gestor/denuncias');
  await expect(page.getByText('Esta área é de acesso restrito a gestores.')).toBeVisible();
});

test('422 FOTO_OBRIGATORIA mantém o diálogo aberto e explica o motivo', async ({
  page,
  request,
}) => {
  const { id } = await criarDenuncia(request, 'Entulho na calçada (foto obrigatória).');

  await avancarPelaApi(page.request, id, 'ENCAMINHADA_REGIONAL');
  await avancarPelaApi(page.request, id, 'EQUIPE_DESIGNADA');
  await page.route('**/api/upload', (rota) => rota.fulfill({ json: { url: FOTO_COMPROVACAO } }));
  await page.route(`**/api/gestor/denuncias/${id}`, (rota) => {
    if (rota.request().method() !== 'PATCH') return rota.fallback();

    return rota.fulfill({
      status: 422,
      json: { erro: { codigo: 'FOTO_OBRIGATORIA', mensagem: 'A foto é obrigatória.' } },
    });
  });

  await page.goto(`/gestor/denuncias/${id}`);
  await page.getByRole('button', { name: 'Avançar para Resolvida' }).click();
  await page
    .getByTestId('campo-foto')
    .setInputFiles({ name: 'comprovacao.png', mimeType: 'image/png', buffer: PNG });
  await page.getByRole('button', { name: 'Confirmar resolução' }).click();

  await expect(
    page.getByRole('dialog').getByText('Envie a foto de comprovação para resolver a denúncia.'),
  ).toBeVisible();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByTestId('situacao-atual')).toHaveText('Equipe designada');
});
