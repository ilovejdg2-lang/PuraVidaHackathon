import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import dotenv from "dotenv";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";

const root = path.resolve(import.meta.dirname, "../..");
dotenv.config({ path: path.join(import.meta.dirname, ".env") });

const sql = fs.readFileSync(
  path.join(root, "supabase/migrations/202612050001_campaign_coordinates.sql"),
  "utf8",
);

if (!process.env.DATABASE_URL) {
  throw new Error("Missing DATABASE_URL");
}

const pool = new pg.Pool(
  postgresConnectionOptions(process.env.DATABASE_URL, process.env.DATABASE_SSL_CA),
);
const client = await pool.connect();
try {
  await client.query(sql);
  console.log("migration_ok");
} finally {
  client.release();
  await pool.end();
}
