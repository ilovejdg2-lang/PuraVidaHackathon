/**
 * Point apps/api/.env runtime DATABASE_URL at resq_app; keep owner as
 * PROVISION_DATABASE_URL. Reads gitignored secret files only.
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
    let v = raw.slice(i + 1).trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[raw.slice(0, i)] = v;
  }
  return out;
}

const rootEnv = parseEnv(fs.readFileSync(path.join(root, ".env.local"), "utf8"));
const appEnv = parseEnv(
  fs.readFileSync(path.join(root, ".agents/logs/neon-app-url.env"), "utf8"),
);
const apiPath = path.join(root, "apps/api/.env");
let lines = fs.existsSync(apiPath)
  ? fs.readFileSync(apiPath, "utf8").split(/\r?\n/)
  : [];

function set(key, value) {
  const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (idx >= 0) lines[idx] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
}

const owner = rootEnv.DATABASE_URL_UNPOOLED || rootEnv.DATABASE_URL;
if (!owner || !appEnv.DATABASE_URL) {
  throw new Error("Missing owner or app DATABASE_URL sources");
}

set("PROVISION_DATABASE_URL", owner);
set("DATABASE_URL", appEnv.DATABASE_URL);
set("DATABASE_SSL_INSECURE", "1");
if (rootEnv.AUTH_SECRET) set("AUTH_SECRET", rootEnv.AUTH_SECRET);
if (rootEnv.WEB_ORIGIN) set("WEB_ORIGIN", rootEnv.WEB_ORIGIN);
if (rootEnv.TRUSTLESS_WORK_API_KEY) {
  set("TRUSTLESS_WORK_API_KEY", rootEnv.TRUSTLESS_WORK_API_KEY);
}

fs.writeFileSync(
  apiPath,
  `${lines.filter((l, i) => !(l === "" && lines[i - 1] === "")).join("\n").replace(/\n+$/, "")}\n`,
);

const runtime = new URL(appEnv.DATABASE_URL.replace(/^postgresql:/, "http:"));
const ownerHost = new URL(owner.replace(/^postgresql:/, "http:")).hostname;
console.log(
  JSON.stringify({
    runtime_user: runtime.username,
    runtime_host: runtime.hostname,
    owner_host: ownerHost,
  }),
);
