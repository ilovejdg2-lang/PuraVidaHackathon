/**
 * Build: regenera `design/README.md` desde el SSOT `design/tokens.json`.
 *
 * Las variables de color de Holocron ya NO se generan como archivo: el plugin
 * `docs-site/inject-tokens-plugin.mjs` las deriva en memoria desde
 * `design/tokens.json` en el build del site. La web deriva su paleta MUI en
 * código (`apps/web/src/theme/fromTokens.ts`). No existe carpeta `generated`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sourcePath } from "./lib.mjs";
import { generateReadme } from "./build-readme.mjs";

async function main() {
  const raw = JSON.parse(await readFile(sourcePath, "utf8"));
  await generateReadme(raw);
  console.log("Wrote design/README.md");
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
