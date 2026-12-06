/**
 * Build design tokens → Holocron CSS vars + MUI JSON + README.
 * SSOT: tokens/tokens.json (W3C). Consumers: style.css (Holocron/Pele), apps/web theme.
 * This is the single entry point for `pnpm tokens:build`.
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { root, sourcePath, outDir, webThemeDir, flattenColors, computeMuiPalette } from "./lib.mjs";
import { generateReadme } from "./build-readme.mjs";

function cssBlock(selector, map) {
  const lines = Object.entries(map).map(([k, v]) => `  --${k}: ${v};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

async function main() {
  const raw = JSON.parse(await readFile(sourcePath, "utf8"));
  const { light, dark, gray, radiusCss } = flattenColors(raw);
  void gray;

  const holocronMap = {
    background: light.background,
    foreground: light.foreground,
    card: light.card,
    "card-foreground": light["card-foreground"],
    primary: light.primary,
    "primary-foreground": light["primary-foreground"],
    secondary: light.secondary,
    "secondary-foreground": light["secondary-foreground"],
    muted: light.muted,
    "muted-foreground": light["muted-foreground"],
    accent: light.accent,
    "accent-foreground": light["accent-foreground"],
    border: light.border,
    "border-subtle": light["border-subtle"],
    // semantic callouts (CORA brand base)
    blue: light.info,
    green: light.success,
    yellow: light.warning,
    orange: light.warning,
    red: light.destructive,
    purple: light.secondary,
  };

  const holocronDark = {
    background: dark.background,
    foreground: dark.foreground,
    card: dark.card,
    "card-foreground": dark["card-foreground"],
    primary: dark.primary,
    "primary-foreground": dark["primary-foreground"],
    secondary: dark.secondary,
    "secondary-foreground": dark["secondary-foreground"],
    muted: dark.muted,
    "muted-foreground": dark["muted-foreground"],
    accent: dark.accent,
    "accent-foreground": dark["accent-foreground"],
    border: dark.border,
    "border-subtle": dark["border-subtle"],
    blue: dark.info,
    green: dark.success,
    yellow: dark.warning,
    orange: dark.warning,
    red: dark.destructive,
    purple: dark.secondary,
  };

  const css = `/* GENERATED from tokens/tokens.json — do not edit. Run: pnpm tokens:build */
${cssBlock(":root", { ...holocronMap, radius: radiusCss, "radius-sm": radiusCss })}

.dark {
${Object.entries(holocronDark)
  .map(([k, v]) => `  --${k}: ${v};`)
  .join("\n")}
}
`;

  const mui = computeMuiPalette(raw);

  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, "holocron-tokens.css"), css, "utf8");
  await writeFile(path.join(outDir, "mui-palette.json"), `${JSON.stringify(mui, null, 2)}\n`, "utf8");

  await mkdir(webThemeDir, { recursive: true });
  await writeFile(path.join(webThemeDir, "mui-palette.json"), `${JSON.stringify(mui, null, 2)}\n`, "utf8");

  await generateReadme(raw);

  console.log("Wrote tokens/generated/holocron-tokens.css");
  console.log("Wrote tokens/generated/mui-palette.json");
  console.log("Wrote apps/web/src/theme/generated/mui-palette.json");
  console.log("Wrote tokens/README.md");
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
