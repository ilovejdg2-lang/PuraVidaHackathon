import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";
import { loadApiEnv } from "./load-api-env.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
loadApiEnv(path.join(here, "../.env"));

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Missing DATABASE_URL");

const ca = process.env.DATABASE_SSL_CA || "";
console.log(
  JSON.stringify({
    caLen: ca.length,
    startsPem: ca.startsWith("-----BEGIN"),
    endsPem: ca.trim().endsWith("-----END CERTIFICATE-----"),
  }),
);

const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();
const ids = [
  "043c64d7-cdf3-4ce5-beae-ecbc90cad705",
  "8cd18d57-4a55-47fa-b8b9-2f7c83210589",
];
for (const id of ids) {
  try {
    const profile = await db.query(
      `select active, platform_admin, phone, address_city, country_code
       from resq.profiles where id=$1`,
      [id],
    );
    const wallets = await db.query(
      `select id,address,network from resq.wallets where user_id=$1`,
      [id],
    );
    console.log(
      JSON.stringify(
        {
          id,
          profile: profile.rows[0] || null,
          wallets: wallets.rows,
        },
        null,
        2,
      ),
    );
  } catch (error) {
    console.error("FAIL", id, error instanceof Error ? error.message : error);
  }
}
const cols = await db.query(
  `select column_name from information_schema.columns
   where table_schema='resq' and table_name='profiles'
   order by ordinal_position`,
);
console.log("profile_columns", cols.rows.map((r) => r.column_name));
const grants = await db.query(
  `select privilege_type, column_name
   from information_schema.column_privileges
   where table_schema='resq' and table_name='profiles' and grantee='resq_api'
   order by column_name, privilege_type`,
);
console.log("resq_api_grants", grants.rows);
const camp = await db.query(
  `select column_name from information_schema.columns
   where table_schema='resq' and table_name='campaigns'
     and column_name in ('demo','latitude','longitude','country_code','status','escrow_contract_id','organization_id')
   order by 1`,
);
console.log("campaign_cols", camp.rows.map((r) => r.column_name));
await db.end();
