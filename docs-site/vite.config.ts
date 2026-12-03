import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { holocron } from "@holocron.so/vite";

const docsSiteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(docsSiteDir, "..");

/** Holocron dogfood — content + docs.json at monorepo root; pnpm install in docs-site/. */
export default defineConfig({
  root: docsSiteDir,
  plugins: [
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