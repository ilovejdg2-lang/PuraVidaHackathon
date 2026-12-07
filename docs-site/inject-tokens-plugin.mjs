/**
 * Vite plugin que inyecta las variables de color de Holocron directamente desde
 * el SSOT `design/tokens.json` — **sin generar ningún archivo**.
 *
 * Reemplaza al antiguo `tokens/generated/holocron-tokens.css` (y al fallback
 * transitorio `docs-site/generated/` que quedó descartado por Jidoka).
 *
 * - `transform`: antepone el bloque `:root/.dark` al `style.css` raíz (que es el
 *   que `docs-site/style.css` importa vía `@import "../style.css"`).
 * - `transformIndexHtml`: además lo inyecta como `<style>` en el `<head>`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderHolocronCss } from "../scripts/tokens/lib.mjs";

const docsSiteDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(docsSiteDir, "..");
const rootStylePath = path.join(repoRoot, "style.css");

let cachedCss = null;

async function getCss() {
  if (!cachedCss) {
    const raw = JSON.parse(await readFile(path.join(repoRoot, "design/tokens.json"), "utf8"));
    cachedCss = renderHolocronCss(raw);
  }
  return cachedCss;
}

export function injectTokensPlugin() {
  return {
    name: "holocron-inject-tokens",
    async transform(code, id) {
      if (path.resolve(id) === rootStylePath) {
        const css = await getCss();
        return { code: `${css}\n${code}`, map: null };
      }
    },
    async transformIndexHtml(html) {
      const css = await getCss();
      return html.replace("</head>", `<style>\n${css}\n</style></head>`);
    },
  };
}
