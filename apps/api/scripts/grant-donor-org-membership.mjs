import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../.env") });

const url = process.env.PROVISION_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("NO_DB");
  process.exit(1);
}

const ORG_ID = "6bab3474-f600-4000-8000-000000000001";
const USER = "8cd18d57-4a55-47fa-b8b9-2f7c83210589";

const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();
const r = await db.query(
  `insert into resq.memberships(organization_id,user_id,role,active)
   values($1,$2,'operator',true)
   on conflict (organization_id,user_id) do update set role='operator', active=true
   returning organization_id, user_id, role, active`,
  [ORG_ID, USER],
);
console.log(JSON.stringify(r.rows, null, 2));
await db.end();
