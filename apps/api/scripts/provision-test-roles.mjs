/**
 * Asigna roles de prueba tras entrar una vez con Google (crea auth.users).
 *
 * Uso:
 *   set PROVISION_DATABASE_URL=...   (o DATABASE_URL)
 *   set RESQ_ORG_USER_ID=<uuid del Google de la organización>
 *   set RESQ_DONOR_USER_ID=<uuid del Google donador>   # opcional
 *   node apps/api/scripts/provision-test-roles.mjs
 *
 * Org demo fija (ONG ficticia): 6bab3474-f600-4000-8000-000000000001
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../.env") });

const orgUserId = process.env.RESQ_ORG_USER_ID;
const donorUserId = process.env.RESQ_DONOR_USER_ID;
const orgId =
  process.env.RESQ_ORG_ID || "6bab3474-f600-4000-8000-000000000001";

const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw new Error("Falta PROVISION_DATABASE_URL o DATABASE_URL");
if (!orgUserId) throw new Error("Falta RESQ_ORG_USER_ID (UUID de auth.users)");
if (donorUserId && donorUserId === orgUserId)
  throw new Error("Donador y organización deben ser UUID distintos");

const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();
try {
  await db.query("begin");
  await db.query(
    "select pg_advisory_xact_lock(hashtext('resq-provision-roles'))",
  );

  for (const id of [orgUserId, donorUserId].filter(Boolean)) {
    await db.query(
      "insert into resq.profiles(id) values($1) on conflict do nothing",
      [id],
    );
  }

  await db.query(
    `insert into resq.organizations(id,name,kind,status,categories)
     values($1,$2,'ngo','verified',$3) on conflict do nothing`,
    [orgId, "ONG de prueba · Guanacaste", []],
  );

  await db.query(
    `insert into resq.memberships(organization_id,user_id,role,active)
     values($1,$2,'operator',true)
     on conflict (organization_id,user_id) do update set role='operator', active=true`,
    [orgId, orgUserId],
  );

  await db.query(
    `insert into resq.audit(actor,action,subject,reason,detail)
     values($1,'seed',$2,'Cuentas de prueba donador/org',$3)`,
    [
      orgUserId,
      orgId,
      JSON.stringify({
        orgUserId,
        donorUserId: donorUserId || null,
        role: "operator",
      }),
    ],
  );

  await db.query("commit");
  console.log(
    JSON.stringify(
      {
        ok: true,
        organizationId: orgId,
        orgUserId,
        donorUserId: donorUserId || null,
        note: "Donador: entra con Google y dona. Org: entra con Google y crea campañas.",
      },
      null,
      2,
    ),
  );
} catch (error) {
  await db.query("rollback");
  throw error;
} finally {
  await db.end();
}
