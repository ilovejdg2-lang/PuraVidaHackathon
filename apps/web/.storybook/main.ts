import { defineMain } from '@storybook/nextjs-vite/node';

import path from "path"

import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
* This function is used to resolve the absolute path of a package.
* It is needed in projects that are set up within a monorepo.
*/
function getAbsolutePath(value: string) {
  return path.dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)))
}

// Ruta absoluta del build de `@humanitarian-platform/shared` (monorepo pnpm).
// Se apunta a `dist` para que vite/rolldown consuma el package compilado.
const SHARED_DIST = path.join(__dirname, '../../../packages/shared/dist');
export default defineMain({
  "stories": [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [
    getAbsolutePath('@chromatic-com/storybook'),
    getAbsolutePath('@storybook/addon-vitest'),
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('@storybook/addon-docs')
  ],
  "framework": getAbsolutePath('@storybook/nextjs-vite'),
  "staticDirs": [
    "../public",
    { "from": "../../../design", "to": "/design" }
  ],
  viteFinal(config) {
    // Monorepo pnpm: resolve the shared workspace package explicitly so
    // rolldown/vite can import `@humanitarian-platform/shared` from stories.
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      '@humanitarian-platform/shared': SHARED_DIST,
    };
    return config;
  }
});