/**
 * Probe org designations, wallets, and donation_escrows for seed campaigns.
 * Does not print secrets.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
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

const ORG_ID = "6bab3474-f600-4000-8000-000000000001";
const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();

const campaigns = await db.query(
  `select c.id, c.name, c.status, c.escrow_status, c.escrow_contract_id is not null as has_contract,
          exists (select 1 from resq.donation_targets t where t.id=c.id) as in_donation_targets
     from resq.campaigns c
    where c.organization_id=$1
    order by c.name`,
  [ORG_ID],
);
console.log("campaigns", JSON.stringify(campaigns.rows, null, 2));

const designations = await db.query(
  `select d.organization_id, d.user_id, d.active, w.id as wallet_id, w.address, w.network
     from resq.designations d
     join resq.wallets w on w.id = d.wallet_id
    where d.organization_id=$1`,
  [ORG_ID],
);
console.log(
  "designations",
  JSON.stringify(
    designations.rows.map((r) => ({
      userId: r.user_id,
      active: r.active,
      walletId: r.wallet_id,
      network: r.network,
      addressPrefix: String(r.address || "").slice(0, 6),
      addressLen: String(r.address || "").length,
    })),
    null,
    2,
  ),
);

const escrows = await db.query(
  `select campaign_id, left(contract_id,8) as contract_prefix, length(contract_id) as contract_len, receiver_wallet_id
     from resq.donation_escrows e
     join resq.campaigns c on c.id = e.campaign_id
    where c.organization_id=$1`,
  [ORG_ID],
);
console.log("donation_escrows", JSON.stringify(escrows.rows, null, 2));

await db.end();
