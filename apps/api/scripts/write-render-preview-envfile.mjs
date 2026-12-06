/**
 * Write a gitignored .env for Render "Add from .env" (Preview only).
 * Uses resq_app runtime URL. Never prints secret values.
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

const api = parseEnv(fs.readFileSync(path.join(root, "apps/api/.env"), "utf8"));
const rootEnv = parseEnv(fs.readFileSync(path.join(root, ".env.local"), "utf8"));
const lines = [
  "NODE_ENV=production",
  "PORT=3001",
  `DATABASE_URL=${api.DATABASE_URL}`,
  "DATABASE_SSL_INSECURE=1",
  `AUTH_SECRET=${rootEnv.AUTH_SECRET || api.AUTH_SECRET || ""}`,
  "WEB_ORIGIN=https://puravida-hackathon.vercel.app",
];
if (rootEnv.TRUSTLESS_WORK_API_KEY) {
  lines.push(`TRUSTLESS_WORK_API_KEY=${rootEnv.TRUSTLESS_WORK_API_KEY}`);
}
if (api.SUPABASE_URL) lines.push(`SUPABASE_URL=${api.SUPABASE_URL}`);
if (api.SUPABASE_SERVICE_ROLE_KEY) {
  lines.push(`SUPABASE_SERVICE_ROLE_KEY=${api.SUPABASE_SERVICE_ROLE_KEY}`);
}

const out = path.join(root, ".agents/logs/render-preview.env");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${lines.join("\n")}\n`);
const host = new URL(api.DATABASE_URL.replace(/^postgresql:/, "http:")).hostname;
console.log(
  JSON.stringify({
    out: ".agents/logs/render-preview.env",
    keys: lines.map((l) => l.split("=")[0]),
    db_host: host,
    db_user: new URL(api.DATABASE_URL.replace(/^postgresql:/, "http:")).username,
  }),
);
