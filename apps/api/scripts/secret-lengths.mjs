import fs from "node:fs";
const text = fs.readFileSync(process.argv[2] || ".env.local", "utf8");
for (const key of process.argv.slice(3)) {
  const m = text.match(new RegExp(`^${key}=(.*)$`, "m"));
  let v = m ? m[1].trim() : "";
  if (
    (v.startsWith('"') && v.endsWith('"')) ||
    (v.startsWith("'") && v.endsWith("'"))
  ) {
    v = v.slice(1, -1);
  }
  console.log(`${key}_len=${v.length}`);
}
