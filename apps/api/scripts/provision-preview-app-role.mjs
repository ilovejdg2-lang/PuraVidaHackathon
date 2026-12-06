/**
 * Create a non-owner runtime role on the current DATABASE_URL (preview/claim).
 * Writes the app connection string to .agents/logs/neon-app-url.env (gitignored).
 *
 * Migration/owner URL stays in apps/api/.env / .env.local.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";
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
if (!url) throw new Error("Missing DATABASE_URL");

const host = new URL(url.replace(/^postgresql:/, "http:")).hostname;
if (!host.includes("neon.tech")) {
  throw new Error(
    `Refusing to provision app role: host ${host} is not a Neon preview endpoint`,
  );
}

const client = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA, {
    insecure: databaseSslInsecureFromEnv(),
  }),
);
await client.connect();
try {
  const mig = await client.query(
    "select count(*)::int as n from public.schema_migrations",
  );
  const camps = await client.query(
    "select count(*)::int as n from resq.campaigns",
  );
  console.log(
    JSON.stringify({
      host,
      migrations: mig.rows[0].n,
      campaigns: camps.rows[0].n,
    }),
  );

  const existing = await client.query(
    "select 1 from pg_roles where rolname = 'resq_app'",
  );
  let password;
  if (existing.rowCount === 0) {
    password = crypto.randomBytes(24).toString("base64url");
    await client.query(
      `create role resq_app login password '${password.replace(/'/g, "''")}'`,
    );
    console.log(JSON.stringify({ app_role: "created" }));
  } else {
    password = crypto.randomBytes(24).toString("base64url");
    await client.query(
      `alter role resq_app with login password '${password.replace(/'/g, "''")}'`,
    );
    console.log(JSON.stringify({ app_role: "password_rotated" }));
  }

  await client.query("grant usage on schema resq, auth, public to resq_app");
  await client.query(
    "grant select, insert, update, delete on all tables in schema resq to resq_app",
  );
  await client.query(
    "grant select, insert, update, delete on all tables in schema auth to resq_app",
  );
  await client.query(
    "grant usage, select on all sequences in schema resq to resq_app",
  );
  await client.query(
    "grant usage, select on all sequences in schema auth to resq_app",
  );
  await client.query(
    "alter default privileges in schema resq grant select, insert, update, delete on tables to resq_app",
  );
  await client.query(
    "alter default privileges in schema auth grant select, insert, update, delete on tables to resq_app",
  );

  const u = new URL(url.replace(/^postgresql:/, "http:"));
  const appUrl = `postgresql://resq_app:${encodeURIComponent(password)}@${u.host}${u.pathname}?sslmode=require`;
  const outDir = path.join(root, ".agents/logs");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "neon-app-url.env"),
    `DATABASE_URL=${appUrl}\nDATABASE_SSL_INSECURE=1\n`,
  );
  console.log(
    JSON.stringify({
      app_url_file: ".agents/logs/neon-app-url.env",
      app_user: "resq_app",
    }),
  );
} finally {
  await client.end();
}
