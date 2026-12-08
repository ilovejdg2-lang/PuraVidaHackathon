import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
// scripts -> api -> apps -> root
const ROOT = path.resolve(here, "../../..");

// Orden de carga: cada archivo puede sobreescribir el anterior.
const CONCERN_FILES = [
  ".env.db", // Database
  ".env.auth", // Auth
  ".env.integrations", // Integrations
  ".env.app", // App / Web
];

/** dotenv handles quoted PEM blocks and trailing comments on their closing line. */
function applyFile(text) {
  for (const [key, value] of Object.entries(dotenv.parse(text)))
    process.env[key] = value.replace(/\\n/g, "\n");
}

/**
 * Load per-concern env files (.env.db, .env.auth, ...) and finally
 * apps/api/.env (either override). Templates live in .env.<concern>.example.
 */
export function loadApiEnv(extraFiles = []) {
  // Callers sometimes pass a single path string; spreading a string would
  // iterate characters and hit EISDIR on "." / path fragments.
  const extras = Array.isArray(extraFiles)
    ? extraFiles
    : extraFiles
      ? [extraFiles]
      : [];
  const targets = [
    ...CONCERN_FILES.map((f) => path.join(ROOT, f)),
    ...extras,
    path.join(here, "../.env"),
  ];
  for (const filePath of targets) {
    if (!fs.existsSync(filePath)) continue;
    if (!fs.statSync(filePath).isFile()) continue;
    applyFile(fs.readFileSync(filePath, "utf8"));
  }
}
