import { test, expect } from '@playwright/test';

// Cases index: filtro por categoria (pills) esconde/mostra cards.

test.describe('cases index', () => {
  test('grid mostra todos os cases por padrao', async ({ page }) => {
    await page.goto('/en/cases/');
    await expect(page.locator('.case-item')).toHaveCount(8);
  });

  test('filtro por categoria reduz o grid', async ({ page }) => {
    await page.goto('/en/cases/');
    await page.locator('.case-filter-btn[data-filter="payments"]').click();
    const visible = page.locator('.case-item:not(.hidden)');
    await expect(visible).toHaveCount(1);
    await expect(visible.locator('.case-title')).toContainText('Multigateway');
  });

  test('filtro All restaura todos os cards', async ({ page }) => {
    await page.goto('/en/cases/');
    await page.locator('.case-filter-btn[data-filter="ai"]').click();
    await expect(page.locator('.case-item:not(.hidden)')).toHaveCount(1);
    await page.locator('.case-filter-btn[data-filter="all"]').click();
    await expect(page.locator('.case-item:not(.hidden)')).toHaveCount(8);
  });
});
