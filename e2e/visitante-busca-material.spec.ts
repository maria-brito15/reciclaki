// e2e/visitante-busca-material.spec.ts
import { expect, test } from '@playwright/test';

test('visitante busca material e vê só pontos ativos que o aceitam', async ({ page }) => {
  await page.goto('/materiais');

  const campo = page.getByLabel('O que você quer descartar?');
  const resultados = page.getByRole('list', { name: 'Resultados da busca' });

  await campo.fill('PILHA');
  await expect(resultados.getByRole('heading', { name: 'Pilhas e baterias' })).toBeVisible();
  await expect(resultados.getByText('Lixeira laranja')).toBeVisible();
  await expect(resultados.getByText('Material perigoso')).toBeVisible();
  await expect(resultados.getByText('Ecoponto do Aglomerado da Serra')).toBeVisible();

  await campo.fill('papelao');
  await expect(resultados.getByRole('heading', { name: 'Papel e papelão' })).toBeVisible();
  await expect(resultados.getByText('Ecoponto do Aglomerado da Serra')).toBeVisible();

  await page
    .getByRole('list', { name: 'Catálogo de materiais' })
    .getByRole('button', { name: 'Plástico' })
    .click();
  await expect(resultados.getByRole('heading', { name: 'Plástico' })).toBeVisible();
  await expect(page.getByText('Não encontramos local ativo para este material')).toBeVisible();
  await expect(page.getByText('Barreiro')).toHaveCount(0);
});

const PONTO_BASE = {
  telefone: null,
  situacao: 'ATIVO',
  aceitaPerigosos: false,
  horarioFuncionamento: [],
  materiaisAceitos: [],
  endereco: {
    logradouro: 'Rua A',
    numero: '1',
    bairro: 'Centro',
    cidade: 'Belo Horizonte',
    estado: 'MG',
    cep: '30000000',
  },
};

test.describe('com localização permitida', () => {
  test.use({
    geolocation: { latitude: -19.9556, longitude: -43.9496 },
    permissions: ['geolocation'],
  });

  test('mostra a distância do ponto', async ({ page }) => {
    await page.goto('/materiais');
    await page.getByLabel('O que você quer descartar?').fill('papelao');
    await page.getByRole('button', { name: 'Usar minha localização' }).click();

    const resultados = page.getByRole('list', { name: 'Resultados da busca' });

    await expect(page.getByText('Pontos ordenados do mais perto para o mais longe.')).toBeVisible();
    await expect(resultados.getByText('Ecoponto do Aglomerado da Serra')).toBeVisible();
    await expect(resultados.getByText(/\d+\s?(m|km)$/).first()).toBeVisible();
  });

  test('lista os pontos do mais perto para o mais longe', async ({ page }) => {
    await page.route('**/api/pontos/busca**', async (rota) => {
      const comLocalizacao = new URL(rota.request().url()).searchParams.has('lat');
      const pontos = comLocalizacao
        ? [
            {
              ...PONTO_BASE,
              id: 'p1',
              nome: 'Zeta perto',
              localizacao: [-43.95, -19.95],
              distanciaMetros: 300,
            },
            {
              ...PONTO_BASE,
              id: 'p2',
              nome: 'Alfa longe',
              localizacao: [-43.9, -19.9],
              distanciaMetros: 7200,
            },
          ]
        : [];

      await rota.fulfill({
        json: [
          {
            id: 'm1',
            nome: 'Papel e papelão',
            corLixeira: 'AZUL',
            instrucoesSeparacao: 'Separe limpo e seco.',
            pontosPorQuilo: 3,
            perigoso: false,
            pontos,
          },
        ],
      });
    });

    await page.goto('/materiais');
    await page.getByLabel('O que você quer descartar?').fill('papel');
    await page.getByRole('button', { name: 'Usar minha localização' }).click();

    const nomes = page.getByRole('list', { name: 'Resultados da busca' }).getByRole('heading', {
      level: 4,
    });

    await expect(nomes).toHaveText(['Zeta perto', 'Alfa longe']);
  });
});

test.describe('com localização negada', () => {
  test.use({ permissions: [] });

  test('avisa e mantém a ordem alfabética', async ({ page, context }) => {
    await context.clearPermissions();
    await page.goto('/materiais');
    await page.getByLabel('O que você quer descartar?').fill('papelao');
    await page.getByRole('button', { name: 'Usar minha localização' }).click();

    await expect(
      page.getByText(
        /Sem permissão para usar sua localização|Não foi possível obter sua localização/,
      ),
    ).toBeVisible();
    await expect(
      page
        .getByRole('list', { name: 'Resultados da busca' })
        .getByText('Ecoponto do Aglomerado da Serra'),
    ).toBeVisible();
  });
});
