/** Print env key names and DB hosts only (no secrets). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const file = path.resolve(root, process.argv[2] || ".env.local");

function strip(v) {
  let s = v.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1);
  }
  return s;
}

const text = fs.readFileSync(file, "utf8");
const keys = [];
const hosts = {};
for (const raw of text.split(/\r?\n/)) {
  if (!raw || raw.startsWith("#") || !raw.includes("=")) continue;
  const i = raw.indexOf("=");
  const key = raw.slice(0, i);
  keys.push(key);
  if (/DATABASE|URL/.test(key) && !/SECRET|KEY|PASSWORD|TOKEN/i.test(key)) {
    try {
      hosts[key] = new URL(
        strip(raw.slice(i + 1)).replace(/^postgresql:/, "http:"),
      ).hostname;
    } catch {
      hosts[key] = "invalid";
    }
  }
}
console.log(JSON.stringify({ file: path.relative(root, file), keys, hosts }, null, 2));
