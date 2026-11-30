import { test, expect } from '@playwright/test';

// i18n: rotas /en e /pt-BR server-side + toggle de locale + scroll restore.
// Assertivas sao pos-hidratacao (SSR serve fallback PT, JS corrige via locales/*.json).

test.describe('i18n routing', () => {
  test('/en e /pt-BR respondem com lang correto', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.goto('/pt-BR/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  });

  test('toggle de idioma preserva o path', async ({ page }) => {
    await page.goto('/en/blog/');
    await page.locator('.language-toggle').first().click();
    await expect(page).toHaveURL(/\/pt-BR\/blog\/?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  });

  test('cards da home mostram titulo EN em /en', async ({ page }) => {
    await page.goto('/en/');
    // case card da home usa data-i18n-en do frontmatter
    await expect(
      page.getByText('Offline-First Clinic Platform').first()
    ).toBeVisible();
  });

  test('cards da home mostram titulo PT em /pt-BR', async ({ page }) => {
    await page.goto('/pt-BR/');
    await expect(
      page.getByText('Plataforma Clínica Offline-First').first()
    ).toBeVisible();
  });

  test('scroll e preservado na troca de idioma', async ({ page }) => {
    await page.goto('/en/blog/');
    await page.locator('footer').scrollIntoViewIfNeeded();
    const before = await page.evaluate(() => window.scrollY);
    expect(before).toBeGreaterThan(100);

    await page.locator('.language-toggle').first().click();
    await page.waitForURL(/\/pt-BR\/blog/);
    // scroll restore via sessionStorage (fallback de 300ms)
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => window.scrollY);
    expect(after).toBeGreaterThan(50);
  });
});
