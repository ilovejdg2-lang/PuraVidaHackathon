import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Web unit tests are pure helpers/proxies — no DOM, no component rendering.
    // Collocate specs next to the modules under test.
    include: ['src/**/*.spec.ts'],
  },
});
