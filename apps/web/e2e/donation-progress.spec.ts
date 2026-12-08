import { test, expect } from '@playwright/test';

// Browser contract test: network responses are controlled; this is NOT a Stellar payment.
test('Given a confirmed donation, When the donor revisits campaigns, Then confirmed progress reaches the goal', async ({ page }) => {
  let confirmed = false;
  await page.route('**/v1/campaigns?**', async (route) => {
    const raised = confirmed ? '10.0000000' : '0.0000000';
    await route.fulfill({ json: { page: 1, pageSize: 12, total: 1, items: [{
      id: '11111111-1111-4111-8111-111111111111', name: 'Campaña E2E Testnet',
      location: 'Costa Rica', status: 'active', assetCode: 'USDC',
      goalAmount: '10.0000000', raisedConfirmed: raised,
      progress: { barPercent: confirmed ? 100 : 0, percentLabel: confirmed ? '100%' : '0%', remaining: confirmed ? '0' : '10' },
    }] } });
  });
  await page.goto('/campanas');
  const card = page.getByRole('article').filter({ hasText: 'Campaña E2E Testnet' });
  await expect(card).toContainText('Recaudado · 0.0000000 USDC');
  await expect(card.getByRole('meter')).toHaveAttribute('aria-valuenow', '0');
  // A real donation must be reconciled by the API first; here only its confirmed read model changes.
  confirmed = true;
  await page.reload();
  await expect(card).toContainText('Recaudado · 10.0000000 USDC');
  await expect(card.getByRole('meter')).toHaveAttribute('aria-valuenow', '100');
});
