import { test, expect } from '@playwright/test';

// Tema: sol/lua (base) + lapis (neobrutal) + modo atracao (4 swaps a cada visita).
// O modo atracao roda ~20s apos cada page load; cliques cancelam na hora.
// Para testar persistencia pos-reload e preciso esperar o settle (~21s).

const NB_SETTLE_MS = 22_000;

test.describe('theme toggles', () => {
  test('estado inicial e neobrutal claro', async ({ page }) => {
    await page.goto('/en/');
    const html = page.locator('html');
    await expect(html).toHaveClass(/neobrutal/);
  });

  test('toggle neobrutal liga/desliga e cancela atracao', async ({ page }) => {
    await page.goto('/en/');
    const html = page.locator('html');
    const nbBtn = page.locator('#theme-toggle-nb');

    await expect(html).toHaveClass(/neobrutal/);
    await nbBtn.click();
    await expect(html).not.toHaveClass(/neobrutal/);
    await expect(nbBtn).toHaveAttribute('aria-pressed', 'false');

    await nbBtn.click();
    await expect(html).toHaveClass(/neobrutal/);
    await expect(nbBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('toggle base alterna light/dark', async ({ page }) => {
    await page.goto('/en/');
    const html = page.locator('html');
    const baseBtn = page.locator('#theme-toggle-base');

    // estado inicial do atracao e light
    await expect(html).toHaveClass(/\blight\b/);
    await baseBtn.click();
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(html).not.toHaveClass(/\blight\b/);

    await baseBtn.click();
    await expect(html).toHaveClass(/\blight\b/);
  });

  test('toggles sobrevivem a navegacao SPA (ViewTransitions)', async ({ page }) => {
    await page.goto('/en/');
    // navega via link interno — ClientRouter troca o DOM sem reload
    await page.locator('a[href="/en/blog"]').first().click();
    await expect(page).toHaveURL(/\/en\/blog/);

    const html = page.locator('html');
    const nbBtn = page.locator('#theme-toggle-nb');
    await expect(nbBtn).toBeVisible();
    await nbBtn.click();
    await expect(html).not.toHaveClass(/neobrutal/);
  });

  test('preferencias persistem apos reload + settle da atracao', async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/en/');

    // usuario escolhe: dark + sem neobrutal
    await page.locator('#theme-toggle-base').click();
    await page.locator('#theme-toggle-nb').click();
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('html')).not.toHaveClass(/neobrutal/);

    await page.reload();
    // atracao roda de novo e depois assenta na preferencia salva
    await page.waitForTimeout(NB_SETTLE_MS);
    const html = page.locator('html');
    await expect(html).toHaveClass(/\bdark\b/);
    await expect(html).not.toHaveClass(/\blight\b/);
    await expect(html).not.toHaveClass(/neobrutal/);
  });
});
