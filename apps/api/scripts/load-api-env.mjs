import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Load apps/api/.env including multiline DATABASE_SSL_CA PEM. */
export function loadApiEnv(filePath = path.join(here, "../.env")) {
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
    if (/^\s*#/.test(raw) || !raw.trim()) continue;
    const m = raw.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2];
    if (
      val.includes("-----BEGIN CERTIFICATE-----") &&
      !val.includes("-----END CERTIFICATE-----")
    ) {
      pendingKey = key;
      pending = [val];
      continue;
    }
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    process.env[key] = val.replace(/\\n/g, "\n");
  }
}
