import { loadApiEnv } from "./load-api-env.mjs";
import pg from "pg";
import {
  databaseSslInsecureFromEnv,
  postgresConnectionOptions,
} from "@humanitarian-platform/shared";

loadApiEnv();
const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.log(JSON.stringify({ ok: false, reason: "no_db_url" }));
  process.exit(0);
}
const u = new URL(url.replace(/^postgresql:/, "http:"));
console.log(
  JSON.stringify({
    host: u.hostname,
    port: u.port || "5432",
    db: u.pathname,
    user: u.username,
    hasPass: Boolean(u.password),
    sslmode: u.searchParams.get("sslmode"),
    insecureSsl: databaseSslInsecureFromEnv(),
  }),
);

const pool = new pg.Pool(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA, {
    insecure: databaseSslInsecureFromEnv(),
  }),
);
const c = await pool.connect();
try {
  const who = await c.query(
    "select current_user, session_user, current_database(), current_schemas(true) as schemas",
  );
  console.log(JSON.stringify({ who: who.rows[0] }));
  const roles = await c.query(
    "select rolname, rolsuper, rolcreaterole, rolcreatedb from pg_roles where rolname = current_user",
  );
  console.log(JSON.stringify({ role: roles.rows[0] }));
  const schemas = await c.query(
    "select nspname, pg_catalog.pg_get_userbyid(nspowner) as owner from pg_namespace where nspname in ('auth','resq','public')",
  );
  console.log(JSON.stringify({ schemas: schemas.rows }));
  const can = await c.query(
    "select has_schema_privilege(current_user, 'public', 'CREATE') as create_public, has_database_privilege(current_user, current_database(), 'CREATE') as create_db",
  );
  console.log(JSON.stringify({ privileges: can.rows[0] }));
  try {
    const authPriv = await c.query(
      "select has_schema_privilege(current_user, 'auth', 'CREATE') as create_auth, has_schema_privilege(current_user, 'auth', 'USAGE') as usage_auth",
    );
    console.log(JSON.stringify({ authPriv: authPriv.rows[0] }));
  } catch (e) {
    console.log(
      JSON.stringify({
        authPrivError: e instanceof Error ? e.message : String(e),
      }),
    );
  }
} finally {
  c.release();
  await pool.end();
}
