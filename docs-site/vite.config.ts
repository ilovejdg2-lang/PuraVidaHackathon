import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { holocron } from "@holocron.so/vite";
import { injectTokensPlugin } from "./inject-tokens-plugin.mjs";

const docsSiteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(docsSiteDir, "..");

/** Holocron dogfood — content + docs.json at monorepo root; pnpm install in docs-site/. */
export default defineConfig({
  root: docsSiteDir,
  // GitHub Pages project site serves under /<repo>/, local dev uses /. Set via
  // HOLOCRON_BASE in the deploy workflow (e.g. /PuraVidaHackathon/).
  base: process.env.HOLOCRON_BASE || "/",
  plugins: [
    injectTokensPlugin(),
    holocron({
      configPath: path.join(repoRoot, "docs.json"),
      pagesDir: repoRoot,
      // Bundle React for RSC/SSR; import-map externals break safe-mdx render.
      externalizeShared: false,
    }),
  ],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    fs: {
      allow: [repoRoot, docsSiteDir],
    },
  },
});