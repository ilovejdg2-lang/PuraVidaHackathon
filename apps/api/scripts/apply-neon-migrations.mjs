/**
 * Apply all supabase/migrations/*.sql in order to a Postgres endpoint
 * (including Neon). SQL is used verbatim — never edited here.
 *
 * Each migration file is self-contained (owns its own `begin; ... commit;`)
 * and is run as a single query so errors surface per file, like
 * `psql -v ON_ERROR_STOP=1`. Execution stops at the first failing file.
 *
 * Usage:
 *   node apps/api/scripts/apply-neon-migrations.mjs
 *
 * Env (from apps/api/.env or the process):
 *   DATABASE_URL            -> required (Neon or Supabase postgres). Falls
 *                              back to PROVISION_DATABASE_URL if set.
 *   DATABASE_SSL_CA         -> optional PEM CA (Neon pooled/paid plans often
 *                              need it); loaded via loadApiEnv.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";
import { loadApiEnv } from "./load-api-env.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
loadApiEnv(path.join(here, "../.env"));

const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "Missing DATABASE_URL (set DATABASE_URL or PROVISION_DATABASE_URL)",
  );
}

const migrationsDir = path.join(root, "supabase/migrations");
const files = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort(); // filename == chronological order

if (files.length === 0) {
  throw new Error(`No .sql migrations found in ${migrationsDir}`);
}

const pool = new pg.Pool(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);

const applied = [];
try {
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const client = await pool.connect();
    try {
      await client.query(sql);
      applied.push(file);
      console.log(`migration_ok ${file}`);
    } finally {
      client.release();
    }
  }
  console.log(`applied ${applied.length}/${files.length} migrations`);
} finally {
  await pool.end();
}
