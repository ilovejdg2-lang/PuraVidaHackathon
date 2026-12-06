/**
 * Apply supabase/migrations/202612050005_material_tracking.sql
 *
 *   node apps/api/scripts/apply-material-tracking-migration.mjs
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
if (!url) throw new Error("Missing DATABASE_URL");

const sql = fs.readFileSync(
  path.join(root, "supabase/migrations/202612050005_material_tracking.sql"),
  "utf8",
);

const pool = new pg.Pool(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
const client = await pool.connect();
try {
  await client.query(sql);
  console.log("migration_ok");
} finally {
  client.release();
  await pool.end();
}
