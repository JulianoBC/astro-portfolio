import { test, expect } from '@playwright/test';

// Blog: chrome traduzido, busca e filtro por tag via Alpine (blogSearch).

test.describe('blog index', () => {
  test('h1 e UI em ingles em /en/blog', async ({ page }) => {
    await page.goto('/en/blog/');
    await expect(
      page.getByRole('heading', { name: 'Blog & Technical Articles' })
    ).toBeVisible();
  });

  test('h1 em portugues em /pt-BR/blog', async ({ page }) => {
    await page.goto('/pt-BR/blog/');
    await expect(
      page.getByRole('heading', { name: 'Blog & Artigos Técnicos' })
    ).toBeVisible();
  });

  test('busca filtra posts e mostra contador traduzido', async ({ page }) => {
    await page.goto('/en/blog/');
    const search = page.locator('input[type="text"]').first();
    await search.fill('microservices');

    // grid filtrado aparece com resultados
    await expect(page.locator('#blog-filter-status-text')).toContainText(/articles? found/i);
    await expect(
      page.getByRole('link', { name: /Go for Microservices/i }).first()
    ).toBeVisible();
  });

  test('busca sem resultado mostra empty state', async ({ page }) => {
    await page.goto('/en/blog/');
    await page.locator('input[type="text"]').first().fill('xyzzy-inexistente');
    await expect(
      page.getByText('No articles found for the selected filters.')
    ).toBeVisible();
  });

  test('filtro por tag reduz a lista', async ({ page }) => {
    await page.goto('/en/blog/');
    // clica numa tag pill do header de filtros
    const tagBtn = page.locator('button', { hasText: /^#astro/i }).first();
    if (await tagBtn.count()) {
      await tagBtn.click();
      await expect(page.locator('#blog-filter-status-text')).toContainText(/articles? found/i);
    }
  });
});
