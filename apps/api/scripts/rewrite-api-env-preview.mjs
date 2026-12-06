/**
 * Rewrite apps/api/.env for Neon preview from .env.local + neon-app-url.env.
 * Drops corrupted multiline leftovers. Never prints secret values.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    if (/^\s*#/.test(raw) || !raw.trim()) continue;
    const i = raw.indexOf("=");
    if (i < 0) continue;
    const key = raw.slice(0, i);
    if (!/^[A-Z][A-Z0-9_]*$/.test(key)) continue;
    let v = raw.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[key] = v;
  }
  return out;
}

const rootEnv = parseEnv(fs.readFileSync(path.join(root, ".env.local"), "utf8"));
const appEnv = parseEnv(
  fs.readFileSync(path.join(root, ".agents/logs/neon-app-url.env"), "utf8"),
);
const existing = parseEnv(fs.readFileSync(path.join(root, "apps/api/.env"), "utf8"));

const owner = rootEnv.DATABASE_URL_UNPOOLED || rootEnv.DATABASE_URL;
const runtime = appEnv.DATABASE_URL;
if (!owner?.includes("neon.tech") || !runtime?.includes("neon.tech")) {
  throw new Error("Missing Neon owner/runtime URLs");
}

const lines = [
  `PORT=${existing.PORT || rootEnv.PORT || "3001"}`,
  `WEB_ORIGIN=${rootEnv.WEB_ORIGIN || existing.WEB_ORIGIN || "http://localhost:3000"}`,
  `WALLET_DOMAIN=${rootEnv.WALLET_DOMAIN || existing.WALLET_DOMAIN || "localhost:3000"}`,
  `DONATIONS_RECONCILIATION=${existing.DONATIONS_RECONCILIATION || "0"}`,
  `DATABASE_SSL_INSECURE=1`,
  `PROVISION_DATABASE_URL=${owner}`,
  `DATABASE_URL=${runtime}`,
];

if (rootEnv.AUTH_SECRET) lines.push(`AUTH_SECRET=${rootEnv.AUTH_SECRET}`);
if (rootEnv.TRUSTLESS_WORK_API_KEY) {
  lines.push(`TRUSTLESS_WORK_API_KEY=${rootEnv.TRUSTLESS_WORK_API_KEY}`);
}
if (existing.SUPABASE_URL) lines.push(`SUPABASE_URL=${existing.SUPABASE_URL}`);
if (existing.SUPABASE_SERVICE_ROLE_KEY) {
  lines.push(`SUPABASE_SERVICE_ROLE_KEY=${existing.SUPABASE_SERVICE_ROLE_KEY}`);
}

fs.writeFileSync(path.join(root, "apps/api/.env"), `${lines.join("\n")}\n`);

const r = new URL(runtime.replace(/^postgresql:/, "http:"));
const o = new URL(owner.replace(/^postgresql:/, "http:"));
console.log(
  JSON.stringify({
    rewritten: "apps/api/.env",
    runtime_user: r.username,
    runtime_host: r.hostname,
    owner_host: o.hostname,
    keys: lines.map((l) => l.split("=")[0]),
  }),
);
