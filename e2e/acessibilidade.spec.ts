// e2e/acessibilidade.spec.ts — axe (WCAG 2.2 AA): zero violações serious/critical.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { CATADOR, CIDADAO, GESTOR, entrar } from './auxiliares';

async function verificar(page: Page) {
  // Espera o conteúdo assíncrono assentar (spinners saem do ar).
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('status').filter({ hasText: /Carregando/ })).toHaveCount(0);

  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // Os mapas são do Leaflet (terceiros); os controles do mapa são avaliados à parte.
    .exclude('.leaflet-container')
    .analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');

  expect(
    graves.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`),
  ).toEqual([]);
}

test.describe('acessibilidade (axe)', () => {
  const PUBLICAS = ['/', '/sobre', '/mapa', '/entrar', '/cadastrar', '/recompensas', '/painel', '/materiais'];

  for (const rota of PUBLICAS) {
    test(`página pública ${rota}`, async ({ page }) => {
      await page.goto(rota);
      await verificar(page);
    });
  }

  test('novo descarte (cidadão)', async ({ page }) => {
    await entrar(page, CIDADAO);
    await page.goto('/descartes/novo');
    await verificar(page);
  });

  test('entrega do catador (alto contraste)', async ({ page }) => {
    await entrar(page, CATADOR);
    await page.goto('/catador/entrega');
    await verificar(page);
  });

  test('gestão de denúncias (gestor)', async ({ page }) => {
    await entrar(page, GESTOR);
    await page.goto('/gestor/denuncias');
    await verificar(page);
  });
});
