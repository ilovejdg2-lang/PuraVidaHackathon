import { test, expect } from '@playwright/test';

test('la app responde y renderiza el body', async ({ page }) => {
  const resp = await page.goto('/');
  expect(resp?.status()).toBeLessThan(500);
  await expect(page.locator('body')).toBeVisible();
});

test('Given the Testnet app, when opening /escrow, then the registered campaign form is shown', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/escrow');
  await expect(page.getByRole('heading', { name: /Crear escrow.*Stellar Testnet/ })).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Verificador independiente/ })).toBeVisible();
  expect(pageErrors).not.toContain('useCavos must be used within a CavosProvider');
});
