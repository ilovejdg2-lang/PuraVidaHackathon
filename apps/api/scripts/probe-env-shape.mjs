import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, "../.env") });
dotenv.config({ path: path.join(here, "../../web/.env.local") });

function host(u) {
  try {
    return new URL(u).origin;
  } catch {
    return u;
  }
}

console.log(
  JSON.stringify(
    {
      WEB_ORIGIN: process.env.WEB_ORIGIN,
      WALLET_DOMAIN: process.env.WALLET_DOMAIN,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      supabaseSame:
        process.env.SUPABASE_URL === process.env.NEXT_PUBLIC_SUPABASE_URL,
      CAVOS_SALT: process.env.NEXT_PUBLIC_CAVOS_APP_SALT,
      CAVOS_ID_SET: Boolean(process.env.NEXT_PUBLIC_CAVOS_APP_ID),
      corsWouldAllowLocal3000:
        (process.env.WEB_ORIGIN ?? "http://localhost:3000") ===
        "http://localhost:3000",
      apiHost: host(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"),
    },
    null,
    2,
  ),
);
