/**
 * Apply migrations using DATABASE_URL from a specific env file (default
 * repo-root .env.local). Does not print connection strings.
 *
 *   node apps/api/scripts/apply-migrations-from-envfile.mjs
 *   node apps/api/scripts/apply-migrations-from-envfile.mjs path/to/.env.preview
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const envFile = path.resolve(
  root,
  process.argv[2] || path.join(root, ".env.local"),
);

if (!fs.existsSync(envFile)) {
  console.error(`missing env file: ${envFile}`);
  process.exit(1);
}

const text = fs.readFileSync(envFile, "utf8");
const env = { ...process.env };
for (const raw of text.split(/\r?\n/)) {
  if (/^\s*#/.test(raw) || !raw.trim()) continue;
  const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  let val = m[2];
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  env[m[1]] = val.replace(/\\n/g, "\n");
}

if (!env.DATABASE_URL && !env.PROVISION_DATABASE_URL) {
  console.error("env file has no DATABASE_URL");
  process.exit(1);
}

// Prefer unpooled for DDL when present.
if (env.DATABASE_URL_UNPOOLED) {
  env.PROVISION_DATABASE_URL = env.DATABASE_URL_UNPOOLED;
}
// Temporary Neon claim previews often need this on Windows without system CAs.
if (!env.DATABASE_SSL_CA) {
  env.DATABASE_SSL_INSECURE = env.DATABASE_SSL_INSECURE || "1";
}

const host = new URL(
  (env.PROVISION_DATABASE_URL || env.DATABASE_URL).replace(
    /^postgresql:/,
    "http:",
  ),
).hostname;
console.log(`migrate_target_host=${host}`);
console.log(`env_file=${path.relative(root, envFile)}`);

const child = spawn(
  process.execPath,
  [path.join(here, "apply-neon-migrations.mjs")],
  { cwd: root, env, stdio: "inherit" },
);
child.on("exit", (code) => process.exit(code ?? 1));
