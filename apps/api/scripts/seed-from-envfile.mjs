import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const envFile = path.resolve(root, process.argv[2] || ".env.local");
const text = fs.readFileSync(envFile, "utf8");
const env = { ...process.env };
for (const raw of text.split(/\r?\n/)) {
  if (/^\s*#/.test(raw) || !raw.trim()) continue;
  const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
  if (!m) continue;
  let v = m[2];
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  env[m[1]] = v.replace(/\\n/g, "\n");
}
if (env.DATABASE_URL_UNPOOLED) env.DATABASE_URL = env.DATABASE_URL_UNPOOLED;
if (!env.DATABASE_SSL_CA) env.DATABASE_SSL_INSECURE = "1";
const host = new URL(env.DATABASE_URL.replace(/^postgresql:/, "http:")).hostname;
console.log(`seed_host=${host}`);
const child = spawn(process.execPath, [path.join(here, "seed-testnet-emergencies.mjs")], {
  cwd: path.join(root, "apps/api"),
  env,
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 1));
