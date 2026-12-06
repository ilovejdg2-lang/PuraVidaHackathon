/**
 * Refresh gitignored Neon claim URLs after a password rotation.
 * Reads connection strings from argv files (no stdout of secrets).
 *
 * Usage:
 *   node apps/api/scripts/refresh-neon-claim-env.mjs \
 *     .agents/logs/neon-owner-pooled.txt \
 *     .agents/logs/neon-owner-direct.txt
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pooledFile = path.resolve(root, process.argv[2] || ".agents/logs/neon-owner-pooled.txt");
const directFile = path.resolve(
  root,
  process.argv[3] || ".agents/logs/neon-owner-direct.txt",
);

function strip(v) {
  let s = v.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1);
  }
  return s;
}

const pooled = strip(fs.readFileSync(pooledFile, "utf8"));
const direct = strip(fs.readFileSync(directFile, "utf8"));
const pooledHost = new URL(pooled.replace(/^postgresql:/, "http:")).hostname;
const directHost = new URL(direct.replace(/^postgresql:/, "http:")).hostname;
if (!pooledHost.includes("neon.tech") || !directHost.includes("neon.tech")) {
  throw new Error("Refusing refresh: hosts are not neon.tech");
}

function upsertEnvFile(filePath, updates) {
  let lines = fs.existsSync(filePath)
    ? fs.readFileSync(filePath, "utf8").split(/\r?\n/)
    : [];
  for (const [key, value] of Object.entries(updates)) {
    const idx = lines.findIndex((l) => l.startsWith(`${key}=`));
    const line = `${key}=${value}`;
    if (idx >= 0) lines[idx] = line;
    else lines.push(line);
  }
  fs.writeFileSync(
    filePath,
    `${lines.filter((l, i) => !(l === "" && lines[i - 1] === "")).join("\n").replace(/\n+$/, "")}\n`,
  );
}

upsertEnvFile(path.join(root, ".env.local"), {
  DATABASE_URL: pooled,
  DATABASE_URL_UNPOOLED: direct,
  DATABASE_SSL_INSECURE: "1",
  NEON_BRANCH: "main",
  NEON_BRANCH_ID: "br-hidden-flower-be97dir8",
});

upsertEnvFile(path.join(root, "apps/api/.env"), {
  PROVISION_DATABASE_URL: direct,
  DATABASE_URL: pooled,
  DATABASE_SSL_INSECURE: "1",
});

console.log(
  JSON.stringify({
    ok: true,
    pooled_host: pooledHost,
    direct_host: directHost,
    note: "owner URLs refreshed; run provision-preview-app-role next",
  }),
);

const provision = spawnSync(
  process.execPath,
  [path.join(root, "apps/api/scripts/provision-preview-app-role.mjs")],
  {
    cwd: path.join(root, "apps/api"),
    env: {
      ...process.env,
      DATABASE_URL: direct,
      PROVISION_DATABASE_URL: direct,
      DATABASE_SSL_INSECURE: "1",
    },
    encoding: "utf8",
  },
);
process.stdout.write(provision.stdout || "");
process.stderr.write(provision.stderr || "");
if (provision.status !== 0) process.exit(provision.status ?? 1);

const sync = spawnSync(
  process.execPath,
  [path.join(root, "apps/api/scripts/sync-preview-runtime-env.mjs")],
  { cwd: path.join(root, "apps/api"), encoding: "utf8" },
);
process.stdout.write(sync.stdout || "");
process.stderr.write(sync.stderr || "");
if (sync.status !== 0) process.exit(sync.status ?? 1);
