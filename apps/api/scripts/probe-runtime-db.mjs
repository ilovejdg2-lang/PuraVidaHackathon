/** Probe DATABASE_URL only (runtime role), never PROVISION_DATABASE_URL. */
import { loadApiEnv } from "./load-api-env.mjs";
import pg from "pg";
import {
  databaseSslInsecureFromEnv,
  postgresConnectionOptions,
} from "@humanitarian-platform/shared";

loadApiEnv();
delete process.env.PROVISION_DATABASE_URL;
const url = process.env.DATABASE_URL;
if (!url) {
  console.log(JSON.stringify({ ok: false, reason: "no_db_url" }));
  process.exit(1);
}
const u = new URL(url.replace(/^postgresql:/, "http:"));
const pool = new pg.Pool(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA, {
    insecure: databaseSslInsecureFromEnv(),
  }),
);
const c = await pool.connect();
try {
  const who = await c.query(
    "select current_user, current_database(), (select count(*)::int from resq.campaigns) as campaigns",
  );
  console.log(
    JSON.stringify({
      host: u.hostname,
      user: u.username,
      who: who.rows[0],
    }),
  );
} finally {
  c.release();
  await pool.end();
}
