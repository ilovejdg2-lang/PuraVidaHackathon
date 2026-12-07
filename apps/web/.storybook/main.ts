import { defineMain } from '@storybook/nextjs-vite/node';

import { dirname, resolve } from "path"

import { fileURLToPath } from "url"

/**
* This function is used to resolve the absolute path of a package.
* It is needed in projects that are set up within a monorepo.
*/
function getAbsolutePath(value: string) {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)))
}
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
      '@humanitarian-platform/shared': resolve(import.meta.dirname, '../../../packages/shared/dist'),
    };
    return config;
  }
});