import { defineConfig } from '@playwright/test';

/**
 * Playwright e2e para apps/web.
 *
 * Correr localmente:
 *   pnpm --filter @humanitarian-platform/web build
 *   pnpm --filter @humanitarian-platform/web test:e2e
 *
 * En CI se construye la app y se levanta `next start` (ver ci.yml → e2e).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'pnpm --filter @humanitarian-platform/web start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
