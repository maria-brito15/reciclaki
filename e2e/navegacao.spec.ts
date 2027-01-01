// e2e/navegacao.spec.ts
import { expect, test } from '@playwright/test';
import { CIDADAO, CATADOR, GESTOR, entrar } from './auxiliares';

test.describe('navegação responsiva', () => {
  test('visitante: Início · Materiais · Impacto · Entrar, e link para a transparência', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/mapa');

    if (isMobile) {
      const barra = page.getByRole('navigation', { name: 'Principal (barra inferior)' });

      await expect(barra).toBeVisible();
      await expect(barra.getByRole('link')).toHaveText(['Início', 'Materiais', 'Impacto', 'Entrar']);
      await expect(page.getByRole('navigation', { name: 'Principal', exact: true })).toBeHidden();
    } else {
      const lateral = page.getByRole('navigation', { name: 'Principal', exact: true });

      await expect(lateral).toBeVisible();
      await expect(page.getByRole('navigation', { name: 'Principal (barra inferior)' })).toBeHidden();
      await expect(lateral.getByRole('link', { name: 'Impacto' })).toHaveAttribute('href', '/painel');
    }

    await expect(page.getByRole('link', { name: 'Cadastrar' }).first()).toBeVisible();
  });

  test('cidadão: Início · Reciclar · Impacto · Perfil, com sub-abas e destino ativo', async ({
    page,
    isMobile,
  }) => {
    await entrar(page, CIDADAO);
    await page.goto('/descartes/novo');

    const nav = page.getByRole('navigation', {
      name: isMobile ? 'Principal (barra inferior)' : 'Principal',
      exact: true,
    });

    await expect(nav.getByRole('link')).toHaveText(['Início', 'Reciclar', 'Impacto', 'Perfil']);
    await expect(nav.getByRole('link', { name: 'Reciclar' })).toHaveAttribute('aria-current', 'page');

    const abas = page.getByRole('navigation', { name: 'Seções' });

    await expect(abas.getByRole('link', { name: 'Novo descarte' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(abas.getByRole('link', { name: 'Entrega' })).toHaveCount(0);

    await abas.getByRole('link', { name: 'Materiais' }).click();
    await expect(page).toHaveURL(/\/materiais$/);
    await expect(nav.getByRole('link', { name: 'Reciclar' })).toHaveAttribute('aria-current', 'page');
  });

  test('catador vê a aba Entrega em "Reciclar"', async ({ page }) => {
    await entrar(page, CATADOR);
    await page.goto('/descartes');

    await expect(
      page.getByRole('navigation', { name: 'Seções' }).getByRole('link', { name: 'Entrega' }),
    ).toBeVisible();
  });

  test('o saldo leva às recompensas', async ({ page }) => {
    await entrar(page, CIDADAO);

    await page.getByRole('banner').getByRole('link', { name: /Resgatar recompensas/ }).click();
    await expect(page.getByRole('heading', { name: 'Recompensas', level: 1 })).toBeVisible();
  });

  test('gestor: menu de gestão com Transparência; "Mais" no mobile', async ({ page, isMobile }) => {
    await entrar(page, GESTOR);
    await page.goto('/gestor/denuncias');

    if (isMobile) {
      const barra = page.getByRole('navigation', { name: 'Gestão (barra inferior)' });

      await expect(barra.getByRole('link')).toHaveText(['Denúncias', 'Sugestões', 'Pontos']);
      await barra.getByRole('button', { name: 'Mais' }).click();

      const mais = page.getByRole('dialog', { name: 'Mais opções' });

      await expect(mais.getByRole('link', { name: 'Transparência' })).toHaveAttribute('href', '/painel');
      await page.keyboard.press('Escape');
      await expect(barra.getByRole('button', { name: 'Mais' })).toBeFocused();
    } else {
      const lateral = page.getByRole('navigation', { name: 'Gestão', exact: true });

      await expect(lateral.getByRole('link')).toHaveText([
        'Denúncias',
        'Sugestões',
        'Pontos',
        'Ocupação',
        'Recolhimentos',
        'Resgates',
        'Transparência',
      ]);
    }
  });

  test('há um "ir para o conteúdo" e um único h1 por tela', async ({ page }) => {
    await page.goto('/mapa');

    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Ir para o conteúdo' })).toBeFocused();
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  });
});
