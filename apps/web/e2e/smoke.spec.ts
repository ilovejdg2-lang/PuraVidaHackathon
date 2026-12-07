import { test, expect } from '@playwright/test';

test('la app responde y renderiza el body', async ({ page }) => {
  const resp = await page.goto('/');
  expect(resp?.status()).toBeLessThan(500);
  await expect(page.locator('body')).toBeVisible();
});
