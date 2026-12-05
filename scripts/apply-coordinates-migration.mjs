import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { postgresConnectionOptions } from "@humanitarian-platform/shared";

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8");
  let pendingKey = null;
  let pending = [];
  for (const raw of text.split(/\r?\n/)) {
    if (pendingKey) {
      pending.push(raw);
      if (raw.includes("-----END CERTIFICATE-----")) {
        let value = pending.join("\n").trim();
        if (value.startsWith('"') && value.endsWith('"')) {
          value = value.slice(1, -1);
        }
        process.env[pendingKey] = value;
        pendingKey = null;
        pending = [];
      }
      continue;
    }
    const match = raw.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!match) continue;
    const key = match[1];
    let value = match[2];
    if (key === "DATABASE_SSL_CA" && value.includes("BEGIN CERTIFICATE")) {
      pendingKey = key;
      pending = [value.replace(/^"/, "")];
      continue;
    }
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

const root = path.resolve(import.meta.dirname, "..");
loadEnv(path.join(root, "apps/api/.env"));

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
