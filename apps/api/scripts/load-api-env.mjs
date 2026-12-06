import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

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

/** Parse a single .env text and apply into process.env (multiline PEM aware). */
function applyFile(text) {
  let pendingKey = null;
  let pending = [];
  for (const raw of text.split(/\r?\n/)) {
    if (pendingKey) {
      pending.push(raw);
      if (raw.includes("-----END CERTIFICATE-----")) {
        let value = pending.join("\n").trim();
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1);
        }
        process.env[pendingKey] = value;
        pendingKey = null;
        pending = [];
      }
      continue;
    }
    if (/^\s*#/.test(raw) || !raw.trim()) continue;
    const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2];
    if (
      val.includes("-----BEGIN CERTIFICATE-----") &&
      !val.includes("-----END CERTIFICATE-----")
    ) {
      pendingKey = key;
      pending = [val];
      continue;
    }
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val.replace(/\\n/g, "\n");
  }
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
