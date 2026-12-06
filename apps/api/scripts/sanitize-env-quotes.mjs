/**
 * Strip surrounding quotes from DATABASE_* values in gitignored env files.
 * Prints hosts only — never connection strings.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function stripQuotes(v) {
  let s = v.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1);
  }
  return s;
}

function sanitize(filePath, keys) {
  if (!fs.existsSync(filePath)) return { file: path.relative(root, filePath), missing: true };
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  const hosts = {};
  const next = lines.map((line) => {
    const i = line.indexOf("=");
    if (i < 0) return line;
    const key = line.slice(0, i);
    if (!keys.includes(key)) return line;
    const value = stripQuotes(line.slice(i + 1));
    try {
      hosts[key] = new URL(value.replace(/^postgresql:/, "http:")).hostname;
    } catch {
      hosts[key] = "invalid";
    }
    return `${key}=${value}`;
  });
  fs.writeFileSync(
    filePath,
    `${next.filter((l, idx) => !(l === "" && next[idx - 1] === "")).join("\n").replace(/\n+$/, "")}\n`,
  );
  return { file: path.relative(root, filePath), hosts };
}

const keys = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "PROVISION_DATABASE_URL"];
console.log(
  JSON.stringify(
    [
      sanitize(path.join(root, ".env.local"), keys),
      sanitize(path.join(root, "apps/api/.env"), keys),
    ],
    null,
    2,
  ),
);
