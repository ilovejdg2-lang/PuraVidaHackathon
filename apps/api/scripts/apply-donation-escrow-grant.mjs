import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";
import { loadApiEnv } from "./load-api-env.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
loadApiEnv(path.join(here, "../.env"));
const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("NO_DB");
  process.exit(1);
}
const sqlPath = path.join(
  here,
  "../../../supabase/migrations/202612050004_donation_escrow_authorize.sql",
);
const sql = fs.readFileSync(sqlPath, "utf8");
const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();
await db.query(sql);
const r = await db.query(
  `select has_table_privilege('resq_api','resq.donation_escrows','insert') as can_insert,
          has_table_privilege('resq_api','resq.donation_escrows','update') as can_update`,
);
console.log(JSON.stringify(r.rows[0]));
await db.end();
