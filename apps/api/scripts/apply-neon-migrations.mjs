/**
 * Apply supabase/migrations/*.sql in order to Postgres (Neon or Supabase).
 *
 * Tracks applied files in public.schema_migrations so re-runs are idempotent
 * on databases that already have earlier schemas (e.g. resq from a prior apply).
 *
 * Usage:
 *   node apps/api/scripts/apply-neon-migrations.mjs
 *
 * Env:
 *   DATABASE_URL or PROVISION_DATABASE_URL
 *   DATABASE_SSL_CA (optional)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import {
  databaseSslInsecureFromEnv,
  postgresConnectionOptions,
} from "@humanitarian-platform/shared";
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
  .sort();

if (files.length === 0) {
  throw new Error(`No .sql migrations found in ${migrationsDir}`);
}

const pool = new pg.Pool(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA, {
    // Preview/claim Neon endpoints on some Windows hosts lack the public CA
    // chain; never set this in production. Prefer DATABASE_SSL_CA when available.
    insecure: databaseSslInsecureFromEnv(),
  }),
);

// Sentinel checks: when a database is partially migrated (resq already present
// but the tracker empty), mark a migration applied only if the object it creates
// actually exists. This avoids skipping genuinely missing migrations (e.g. new
// stubs) just because their filename sorts below an arbitrary cutoff.
// Grant-only migrations have no sentinel and are always (re)run: they are
// idempotent and wrapped in exception guards.
const SENTINELS = {
  "202612020001_neon_auth_users_stub.sql":
    "select 1 where to_regclass('auth.users') is not null",
  "202612030001_identity.sql":
    "select 1 where to_regclass('resq.profiles') is not null",
  "202612040001_campaigns.sql":
    "select 1 where to_regclass('resq.campaigns') is not null",
  "202612040002_transparency.sql":
    "select 1 where to_regclass('resq.campaign_disbursements') is not null",
  "202612040003_economic_donations.sql":
    "select 1 where to_regclass('resq.donation_escrows') is not null",
  "202612040004_custody.sql":
    "select 1 where to_regclass('resq.custody_release_intents') is not null",
  "202612040004z_storage_buckets_stub.sql":
    "select 1 where to_regclass('storage.buckets') is not null",
  "202612040005_custody_approvals.sql":
    "select 1 where to_regclass('resq.custody_approval_intents') is not null",
  "202612050001_campaign_coordinates.sql":
    "select 1 from information_schema.columns where table_schema='resq' and table_name='campaigns' and column_name='latitude'",
  "202612050002_donor_contact_latam_geo.sql":
    "select 1 from information_schema.columns where table_schema='resq' and table_name='profiles' and column_name='country_code'",
  "202612050003_material_needs.sql":
    "select 1 where to_regclass('resq.campaign_needs') is not null",
  "202612050005_material_tracking.sql":
    "select 1 where to_regclass('resq.material_points') is not null",
  "202612050006_escrow_deployment_intents.sql":
    "select 1 where to_regclass('resq.campaign_escrow_deployments') is not null",
  "202612050007_demo_organization_onboarding.sql":
    "select 1 where to_regclass('resq.demo_organization_owners') is not null",
};

const applied = [];
const skipped = [];
try {
  const boot = await pool.connect();
  try {
    await boot.query(`
      create table if not exists public.schema_migrations (
        id text primary key,
        applied_at timestamptz not null default now()
      )
    `);
    // Baseline: only for partially migrated DBs (resq namespace already present,
    // tracker empty). Mark each file applied only when its sentinel object
    // actually exists, so missing migrations still run.
    const { rows: tracker } = await boot.query(
      "select count(*)::int as n from public.schema_migrations",
    );
    if (tracker[0]?.n === 0) {
      const { rows: resq } = await boot.query(
        "select 1 from pg_namespace where nspname = 'resq'",
      );
      if (resq.length > 0) {
        let baselined = 0;
        for (const file of files) {
          const sentinel = SENTINELS[file];
          if (!sentinel) continue; // grant-only: leave to run idempotently
          const { rows: found } = await boot.query(sentinel);
          if (found.length > 0) {
            await boot.query(
              "insert into public.schema_migrations(id) values ($1) on conflict do nothing",
              [file],
            );
            baselined += 1;
          }
        }
        console.log(
          `baseline_marked ${baselined} migrations (per-object sentinels)`,
        );
      }
    }
  } finally {
    boot.release();
  }

  for (const file of files) {
    const client = await pool.connect();
    try {
      const { rows } = await client.query(
        "select 1 from public.schema_migrations where id = $1",
        [file],
      );
      if (rows.length > 0) {
        skipped.push(file);
        console.log(`migration_skip ${file}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query(
          "insert into public.schema_migrations(id) values ($1)",
          [file],
        );
        await client.query("commit");
      } catch (err) {
        await client.query("rollback");
        throw err;
      }
      applied.push(file);
      console.log(`migration_ok ${file}`);
    } finally {
      client.release();
    }
  }
  console.log(
    `applied ${applied.length}; skipped ${skipped.length}; total ${files.length}`,
  );
} finally {
  await pool.end();
}
