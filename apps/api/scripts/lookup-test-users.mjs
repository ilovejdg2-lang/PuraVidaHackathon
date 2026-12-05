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

const emails = [
  "mariadelmardiaz379@gmail.com",
  "ilovejdg2@gmail.com",
];

const db = new pg.Client(
  postgresConnectionOptions(url, process.env.DATABASE_SSL_CA),
);
await db.connect();
const users = await db.query(
  `select id, email, created_at from auth.users where email = any($1::text[]) order by email`,
  [emails],
);
console.log("users", JSON.stringify(users.rows, null, 2));

const profiles = await db.query(
  `select p.id, u.email, p.platform_admin,
          coalesce(
            json_agg(json_build_object('org', m.organization_id, 'role', m.role, 'active', m.active))
              filter (where m.organization_id is not null),
            '[]'
          ) as memberships
     from resq.profiles p
     join auth.users u on u.id = p.id
     left join resq.memberships m on m.user_id = p.id
    where u.email = any($1::text[])
    group by p.id, u.email, p.platform_admin`,
  [emails],
);
console.log("profiles", JSON.stringify(profiles.rows, null, 2));
await db.end();
