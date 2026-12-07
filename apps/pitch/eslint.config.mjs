import { defineConfig, globalIgnores } from "eslint/config";
import baseConfig from "@humanitarian-platform/config/eslint/base.mjs";

// `apps/pitch` es una app Vite/React, no Next: hereda sólo la base compartida.
export default defineConfig([
  ...baseConfig,
  globalIgnores(["dist/**"]),
]);
