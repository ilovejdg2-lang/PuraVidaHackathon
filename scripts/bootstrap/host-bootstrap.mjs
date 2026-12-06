#!/usr/bin/env node
/**
 * Host bootstrap (Windows / Git Bash / macOS / Linux) without requiring Podman.
 * Complements `make bootstrap` (Podman rootless dogfood).
 *
 * Steps:
 *  1. Check Node/pnpm engines
 *  2. Copy env templates if missing (never overwrite secrets)
 *  3. pnpm install --frozen-lockfile + build packages/apps
 *  4. If DATABASE_URL set → apply Neon/Postgres migrations
 *  5. If BOOTSTRAP_SEED=1 → seed Testnet emergencies (idempotent)
 *  6. Optional: start web+api and smoke-wait (--start)
 *
 * Usage:
 *   node scripts/bootstrap/host-bootstrap.mjs
 *   node scripts/bootstrap/host-bootstrap.mjs --start
 *   node scripts/bootstrap/host-bootstrap.mjs --skip-build
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const logDir = path.join(root, ".cache", "logs");
fs.mkdirSync(logDir, { recursive: true });

const args = new Set(process.argv.slice(2));
const start = args.has("--start");
const skipBuild = args.has("--skip-build");
const skipMigrate = args.has("--skip-migrate");

function log(msg) {
  const line = `[bootstrap] ${msg}`;
  console.log(line);
  fs.appendFileSync(path.join(logDir, "host-bootstrap.log"), line + "\n");
}

function fail(msg, code = 1) {
  console.error(`[bootstrap:error] ${msg}`);
  fs.appendFileSync(
    path.join(logDir, "host-bootstrap.log"),
    `[error] ${msg}\n`,
  );
  process.exit(code);
}

function run(cmd, cmdArgs, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
      env: { ...process.env, ...opts.env },
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${cmdArgs.join(" ")} exited ${code}`));
    });
  });
}

function ensureEnvFromExample(exampleRel, destRel) {
  const example = path.join(root, exampleRel);
  const dest = path.join(root, destRel);
  if (!fs.existsSync(example)) return;
  if (fs.existsSync(dest)) {
    log(`keep existing ${destRel}`);
    return;
  }
  fs.copyFileSync(example, dest);
  log(`created ${destRel} from ${exampleRel} (fill secrets before migrate/start)`);
}

async function waitHttp(url, ms = 120_000) {
  const startAt = Date.now();
  while (Date.now() - startAt < ms) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status < 500) {
        log(`ready ${url} → ${res.status}`);
        return;
      }
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(`timeout waiting for ${url}`);
}

async function main() {
  log(`root=${root}`);
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  if (nodeMajor < 24) fail(`Node >= 24.9 required (got ${process.version})`);

  ensureEnvFromExample(".env.local.example", ".env.local");
  ensureEnvFromExample(".env.db.example", ".env.db");
  ensureEnvFromExample(".env.auth.example", ".env.auth");
  ensureEnvFromExample(".env.integrations.example", ".env.integrations");
  ensureEnvFromExample(".env.app.example", ".env.app");
  ensureEnvFromExample("apps/web/.env.example", "apps/web/.env.local");
  ensureEnvFromExample("apps/api/.env.example", "apps/api/.env");

  if (!skipBuild) {
    log("pnpm install --frozen-lockfile");
    await run("pnpm", ["install", "--frozen-lockfile"]);
    log("build packages + apps");
    await run("pnpm", ["--filter", "./packages/*", "build"]);
    await run("pnpm", ["tokens:build"]).catch(() =>
      log("tokens:build skipped or failed (non-fatal for API-only)"),
    );
    log("typecheck");
    await run("pnpm", ["typecheck"]);
  }

  // Load env for migrate decision
  for (const f of [".env.local", ".env.db", "apps/api/.env"]) {
    const p = path.join(root, f);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!m || process.env[m[1]]) continue;
      let v = m[2].trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      process.env[m[1]] = v;
    }
  }

  const dbUrl = process.env.DATABASE_URL || process.env.PROVISION_DATABASE_URL;
  const dbLooksReal =
    !!dbUrl &&
    !/USER:PASSWORD|HOST\/DB|example\.com|changeme|replace/i.test(dbUrl);
  if (!skipMigrate && dbLooksReal) {
    log("apply Neon/Postgres migrations");
    try {
      await run("node", ["apps/api/scripts/apply-neon-migrations.mjs"]);
      if (process.env.BOOTSTRAP_SEED === "1") {
        log("seed Testnet emergencies (idempotent)");
        await run("node", ["apps/api/scripts/seed-testnet-emergencies.mjs"]);
      }
    } catch (err) {
      log(
        `migrate/seed failed (continuing): ${err instanceof Error ? err.message : String(err)}`,
      );
      log(
        "Set a real DATABASE_URL (Neon non-prod) to enable migrate; secrets stay out of Git",
      );
    }
  } else {
    log(
      "DATABASE_URL missing or placeholder — skipped migrate/seed. Set Neon URL in .env.db or apps/api/.env",
    );
  }

  log("unit tests (api materials + identity session + shared)");
  await run("pnpm", [
    "--filter",
    "@humanitarian-platform/shared",
    "exec",
    "vitest",
    "run",
    "test/authjs-profile-id.spec.ts",
  ]);
  await run("pnpm", [
    "--filter",
    "@humanitarian-platform/api",
    "exec",
    "vitest",
    "run",
    "src/identity/session.spec.ts",
  ]);

  if (start) {
    log("starting web :3000 and api :3001");
    const api = spawn(
      "pnpm",
      ["--filter", "@humanitarian-platform/api", "dev"],
      {
        cwd: root,
        shell: process.platform === "win32",
        stdio: "inherit",
        detached: true,
        env: process.env,
      },
    );
    const web = spawn(
      "pnpm",
      ["--filter", "@humanitarian-platform/web", "dev"],
      {
        cwd: root,
        shell: process.platform === "win32",
        stdio: "inherit",
        detached: true,
        env: process.env,
      },
    );
    api.unref();
    web.unref();
    fs.writeFileSync(
      path.join(logDir, "host-bootstrap.pids"),
      `api=${api.pid}\nweb=${web.pid}\n`,
    );
    await waitHttp("http://127.0.0.1:3001/v1/health");
    await waitHttp("http://127.0.0.1:3000/");
    log("URLs: web http://127.0.0.1:3000  api http://127.0.0.1:3001/v1/health");
    log(`logs: ${logDir}`);
  }

  log("bootstrap OK");
}

main().catch((err) => fail(err instanceof Error ? err.message : String(err)));
