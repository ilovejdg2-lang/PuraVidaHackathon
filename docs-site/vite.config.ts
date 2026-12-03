import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { holocron } from "@holocron.so/vite";

const docsSiteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(docsSiteDir, "..");

/** Holocron dogfood — docs.json + business/ at monorepo root. */
export default defineConfig({
  root: repoRoot,
  plugins: [holocron()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
});
