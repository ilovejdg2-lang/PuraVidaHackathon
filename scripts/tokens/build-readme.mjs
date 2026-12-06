/**
 * Generate tokens/README.md from the SSOT (tokens/tokens.json).
 * Cascades the real resolved hex values (CORA palette) into the `<Color>` MDX
 * blocks and the hex tables, so the docs can never drift from the source.
 * Invoked by `pnpm tokens:build` (via build.mjs) or standalone via `pnpm tokens:readme`.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root, flattenColors, computeMuiPalette } from "./lib.mjs";

const sourcePath = path.join(root, "tokens/tokens.json");
const hex = (v) => (typeof v === "string" && v.startsWith("#") ? v.toLowerCase() : String(v));

/** Render a Holocron `<Color.Row title="…">` block of `Color.Item` entries. */
function colorRow(title, items) {
  const atoms = items
    .map(({ name, value }) => `    <Color.Item name="${name}" value="${hex(value)}" />`)
    .join("\n");
  return `<Color>\n  <Color.Row title="${title}">\n${atoms}\n  </Color.Row>\n</Color>`;
}

/** Render a markdown `| col1 | col2 |` table. */
function table(header, rows) {
  const sep = header.map(() => "---").join(" | ");
  const body = rows.map((r) => `| ${r.join(" | ")} |`).join("\n");
  return `| ${header.join(" | ")} |\n| ${sep} |\n${body}`;
}

export function renderReadme(raw) {
  const { light, dark, gray, brand, borderRadius } = flattenColors(raw);
  const mui = computeMuiPalette(raw);

  const grayItems = Object.entries(gray).map(([step, value]) => ({ name: `gray.${step}`, value }));
  const brandItems = Object.entries(brand).map(([name, value]) => ({ name, value }));
  const lightItems = Object.entries(light).map(([name, value]) => ({ name, value }));
  const darkItems = Object.entries(dark).map(([name, value]) => ({ name, value }));

  const semanticTable = (map) =>
    table(
      ["Token SSOT", "Variable CSS", "Hex resuelto"],
      Object.entries(map).map(([k, v]) => [`\`semantic.*.${k}\``, `\`--${k}\``, `\`${hex(v)}\``]),
    );

  const muiTable = (items) =>
    table(
      ["Clave MUI", "Hex", "Token SSOT"],
      items.map(([key, value, source]) => [`\`${key}\``, `\`${hex(value)}\``, `\`${source}\``]),
    );

  return `---
rendering: static
title: Tokens de diseño
description: Fuente única de verdad (SSOT) — paleta CORA y forma del monorepo.
---

# Tokens de diseño

\`tokens/tokens.json\` es la **fuente única de verdad (SSOT)** para color y forma del monorepo.
La paleta activa es **CORA** (\`color.brand.*\`). Nada de lo que se muestra o se consume se
escribe a mano: todo se deriva del JSON por \`pnpm tokens:build\`.

## Quién consume qué

| Consumidor | Artefacto generado | Uso |
| --- | --- | --- |
| Holocron (docs + diagramas Pele) | \`tokens/generated/holocron-tokens.css\` | Import en \`style.css\` → variables CSS \`:root\` / \`.dark\` |
| Material UI (\`apps/web\`) | \`tokens/generated/mui-palette.json\` | Copia en \`apps/web/src/theme/generated/\` → \`brandedTheme.ts\` (\`createTheme\`) |
| \`docs.json\` (acento del sitio) | Manual / derivado del build | \`colors.primary\` / \`light\` / \`dark\` deben coincidir con la escala |
| Documentación de tokens | \`tokens/README.md\` | Regenerado por \`scripts/tokens/build-readme.mjs\` — no editar a mano |

Regenerar después de editar el JSON:

\`\`\`bash
pnpm tokens:build   # css + mui-palette + README
# o solo el README:
pnpm tokens:readme
\`\`\`

**Prohibido** editar a mano:
- \`tokens/generated/*\`
- \`apps/web/src/theme/generated/*\`
- los valores de color y hex de \`tokens/README.md\`

Si cambiás un color/tipografía: actualizá \`tokens.json\`, corré \`pnpm tokens:build\`, y commité
los artefactos regenerados en el mismo PR.

---

## Muestras de color en esta página

Holocron interpreta este Markdown como MDX. Los bloques \`<Color>\`, \`<Color.Row>\` y
\`<Color.Item>\` son componentes del propio motor (equivalentes Mintlify): dibujan rectángulos con
el \`hex\` o \`rgba\` indicado. El script \`build-readme.mjs\` regenera estos bloques desde
\`tokens.json\`, así que siempre muestran los valores reales.

---

## Marca CORA (\`color.brand.*\`)

La paleta activa del monorepo es **CORA**. Se define directamente en el SSOT bajo
\`color.brand.*\` y alimenta todos los semánticos de abajo (\`semantic.light.*\` /
\`semantic.dark.*\`): nada de lo que se muestra o consume se escribe a mano.

${colorRow("Paleta CORA", brandItems)}

La paleta CORA alimenta los semánticos Holocron y el tema MUI activo (\`brandedTheme.ts\`).
Los semánticos resueltos se despliegan más abajo; la escala de grises queda como referencia
W3C secundaria más adelante.

---

## Semánticos Holocron (\`semantic.light\` / \`semantic.dark\`)

Cada clave apunta a un token base con referencias \`{color.brand.*}\`. Tras el build quedan como
variables CSS (prefijo \`--\`).

### Tema claro (\`:root\`)

${semanticTable(light)}

${colorRow("Semánticos · claro", lightItems)}

### Tema oscuro (\`.dark\`)

${semanticTable(dark)}

${colorRow("Semánticos · oscuro", darkItems)}

---

## Escala de grises (\`color.gray.*\`)

Referencia W3C directa en el SSOT (no pasa por \`semantic\`). Rampa conservada por
compatibilidad (\`primary\`/\`secondary\` extremos, \`text.disabled\`).

${colorRow("Grises (rampa conservada)", grayItems)}

${colorRow("Neutros", [
  { name: "white", value: raw.color.white.$value },
  { name: "black", value: raw.color.black.$value },
])}

El script \`scripts/tokens/build.mjs\` usa \`color.gray.*\` para los tonos \`light\` / \`dark\` de
\`primary\` y \`secondary\` en MUI, y \`color.gray.500\` para \`text.disabled\`.

---

## Superficie completa de paleta MUI

\`apps/web/src/theme/brandedTheme.ts\` hace \`createTheme({ palette: …, shape: … })\` con el JSON generado.
La tabla siguiente es el contrato del monorepo: cada clave que Material UI espera en \`PaletteOptions\`,
de dónde sale hoy y qué token SSOT la gobierna.

### \`palette.mode\` y \`shape\`

| Clave MUI | Valor actual | Origen SSOT |
| --- | --- | --- |
| \`palette.mode\` | \`light\` | Fijado en \`build.mjs\` (tema oscuro MUI: pendiente) |
| \`shape.borderRadius\` | \`${borderRadius}\` | \`shape.radius.sm\` en \`tokens.json\` |

### \`primary\` y \`secondary\`

${muiTable([
  ["primary.main", mui.palette.primary.main, "semantic.light.primary"],
  ["primary.light", mui.palette.primary.light, "color.gray.600"],
  ["primary.dark", mui.palette.primary.dark, "color.gray.950"],
  ["primary.contrastText", mui.palette.primary.contrastText, "semantic.light.primary-foreground"],
])}

${colorRow("MUI · primary", [
  { name: "main", value: mui.palette.primary.main },
  { name: "light", value: mui.palette.primary.light },
  { name: "dark", value: mui.palette.primary.dark },
  { name: "contrastText", value: mui.palette.primary.contrastText },
])}

${muiTable([
  ["secondary.main", mui.palette.secondary.main, "semantic.light.secondary"],
  ["secondary.light", mui.palette.secondary.light, "color.gray.400"],
  ["secondary.dark", mui.palette.secondary.dark, "color.gray.700"],
  ["secondary.contrastText", mui.palette.secondary.contrastText, "semantic.light.secondary-foreground"],
])}

${colorRow("MUI · secondary", [
  { name: "main", value: mui.palette.secondary.main },
  { name: "light", value: mui.palette.secondary.light },
  { name: "dark", value: mui.palette.secondary.dark },
  { name: "contrastText", value: mui.palette.secondary.contrastText },
])}

### Estados semánticos (\`error\`, \`warning\`, \`info\`, \`success\`)

Solo definimos \`main\` en el generador; MUI puede derivar \`light\` / \`dark\` / \`contrastText\` con
\`augmentColor\` si más adelante ampliamos el build.

${muiTable([
  ["error.main", mui.palette.error.main, "semantic.light.destructive"],
  ["warning.main", mui.palette.warning.main, "semantic.light.warning"],
  ["info.main", mui.palette.info.main, "semantic.light.info"],
  ["success.main", mui.palette.success.main, "semantic.light.success"],
])}

${colorRow("MUI · feedback", [
  { name: "error.main", value: mui.palette.error.main },
  { name: "warning.main", value: mui.palette.warning.main },
  { name: "info.main", value: mui.palette.info.main },
  { name: "success.main", value: mui.palette.success.main },
])}

### \`background\`, \`text\`, \`divider\`

${muiTable([
  ["background.default", mui.palette.background.default, "semantic.light.background"],
  ["background.paper", mui.palette.background.paper, "semantic.light.card"],
  ["text.primary", mui.palette.text.primary, "semantic.light.foreground"],
  ["text.secondary", mui.palette.text.secondary, "semantic.light.muted-foreground"],
  ["text.disabled", mui.palette.text.disabled, "color.gray.500"],
  ["divider", mui.palette.divider, "semantic.light.border"],
])}

${colorRow("MUI · fondo y texto", [
  { name: "background.default", value: mui.palette.background.default },
  { name: "background.paper", value: mui.palette.background.paper },
  { name: "text.primary", value: mui.palette.text.primary },
  { name: "text.secondary", value: mui.palette.text.secondary },
  { name: "text.disabled", value: mui.palette.text.disabled },
  { name: "divider", value: mui.palette.divider },
])}

### \`action\` (interacción)

**No** están en \`tokens/tokens.json\` ni en \`mui-palette.json\`. \`createTheme\` los rellena con los
defaults de Material UI (modo claro). El monorepo debe asumir estas claves existen en runtime; cuando
queramos control total, habrá que extender \`build.mjs\` y el SSOT.

| Clave MUI | Valor (tema actual) | Token SSOT hoy |
| --- | --- | --- |
| \`action.active\` | \`rgba(0, 0, 0, 0.54)\` | — (default MUI) |
| \`action.hover\` | \`rgba(0, 0, 0, 0.04)\` | — |
| \`action.selected\` | \`rgba(0, 0, 0, 0.08)\` | — |
| \`action.disabled\` | \`rgba(0, 0, 0, 0.26)\` | — |
| \`action.disabledBackground\` | \`rgba(0, 0, 0, 0.12)\` | — |
| \`action.focus\` | \`rgba(0, 0, 0, 0.12)\` | — |

${colorRow("MUI · action (defaults)", [
  { name: "hover", value: "rgba(0, 0, 0, 0.04)" },
  { name: "selected", value: "rgba(0, 0, 0, 0.08)" },
  { name: "disabled", value: "rgba(0, 0, 0, 0.26)" },
  { name: "disabledBackground", value: "rgba(0, 0, 0, 0.12)" },
  { name: "focus", value: "rgba(0, 0, 0, 0.12)" },
  { name: "active", value: "rgba(0, 0, 0, 0.54)" },
])}

### \`common\` y \`grey\`

| Clave MUI | Origen |
| --- | --- |
| \`common.black\` / \`common.white\` | Defaults MUI (\`#000\` / \`#fff\`); coinciden con \`color.black\` / \`color.white\` del SSOT |
| \`grey.50\` … \`grey.900\` | Defaults MUI; **deben** mantenerse alineados con \`color.gray.*\` (hoy coinciden en 50–900) |
| \`grey.A100\` … \`A700\` | Solo MUI (acentos Material); sin token SSOT todavía |

---

## Temas del monorepo

| Tema | Archivo | Estado |
| --- | --- | --- |
| \`grayscaleTheme\` | \`apps/web/src/theme/grayscaleTheme.ts\` | **Histórico** (pre-CORA). Se conserva intacto por referencia y compatibilidad. |
| \`brandedTheme\` | \`apps/web/src/theme/brandedTheme.ts\` | **Activo** — CORA (terracota/marfil, Anton + Inter, borderRadius 0, botones planos). Usado por \`AppProviders.tsx\`. |

---

## Mapa mental SSOT → consumidores

\`\`\`mermaid
flowchart LR
  JSON["tokens/tokens.json"]
  BUILD["pnpm tokens:build"]
  CSS["holocron-tokens.css"]
  MUI["mui-palette.json"]
  README["tokens/README.md"]
  WEB["brandedTheme.ts"]
  DOC["style.css + Holocron"]
  CHECK["scripts/tokens/check.mjs"]

  JSON --> BUILD
  BUILD --> CSS
  BUILD --> MUI
  BUILD --> README
  MUI --> WEB
  CSS --> DOC
  JSON -.-> CHECK
  WEB -.-> CHECK
  DOC -.-> CHECK
\`\`\`

\`semantic.light.*\` concentra la mayoría de decisiones de producto; \`color.brand.*\` aporta la paleta
CORA; \`color.gray.*\` aporta la rampa y los extremos de \`primary\`/\`secondary\`; \`action.*\` queda fuera
del SSOT hasta el siguiente corte de diseño.

---

## El guard SSOT (\`pnpm tokens:check\`)

\`scripts/tokens/check.mjs\` valida en CI (y en \`prebuild\`/\`predev\`) que la cascada no se rompa:
- **Prohibido** hardcodear hex en \`apps/web/src\` / \`apps/web/app\` fuera de \`tokens/generated/\`,
  \`apps/web/src/theme/generated/\` y las excepciones justificadas documentadas en el propio check.
- \`docs.json\` → \`colors\` debe coincidir con los valores resueltos de tokens.
- \`tokens/README.md\` debe estar sincronizado con el JSON (se regenera en memoria y se compara).

Excepciones justificadas (no son marca, sino contraste funcional / assets externos):
- QR y etiquetas de impresión (\`QrLabel.tsx\`, \`LabelsPrintView.tsx\`, \`History.tsx\`): monocromo de alto contraste (\`#000\`, \`#fff\`, grises neutros).
- Logo SVG de Google en \`AuthScreen.tsx\`: colores oficiales de marca del proveedor de identidad.
- Panel oscuro de billetera en \`account.tsx\`: variante de superficie \`#303030\` (gris intermedio sin tokenizar todavía).
- Filtros de mapa con color geográfico \`#CED9D5\` (agua CORA) en \`EmergenciesMap.tsx\` / \`mapa/page.tsx\`.
`;
}

async function main() {
  const { readFile, writeFile } = await import("node:fs/promises");
  const raw = JSON.parse(await readFile(sourcePath, "utf8"));
  await writeFile(path.join(root, "tokens/README.md"), renderReadme(raw), "utf8");
  console.log("Wrote tokens/README.md");
}

/**
 * Regenerate the README from a parsed token dict (used by build.mjs).
 * Exported so the build pipeline can cascade the README in the same run.
 */
export async function generateReadme(raw) {
  const { writeFile } = await import("node:fs/promises");
  const input = raw ?? JSON.parse(await (await import("node:fs/promises")).readFile(sourcePath, "utf8"));
  await writeFile(path.join(root, "tokens/README.md"), renderReadme(input), "utf8");
  return path.join(root, "tokens/README.md");
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
