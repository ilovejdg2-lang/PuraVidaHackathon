/**
 * Build design tokens → Holocron CSS vars + MUI JSON.
 * SSOT: tokens/tokens.json (W3C). Consumers: style.css (Holocron/Pele), apps/web theme.
 */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const sourcePath = path.join(root, "tokens/tokens.json");
const outDir = path.join(root, "tokens/generated");

function resolveRef(value, dict, stack = []) {
  if (typeof value !== "string" || !value.startsWith("{") || !value.endsWith("}")) {
    return value;
  }
  const ref = value.slice(1, -1);
  if (stack.includes(ref)) {
    throw new Error(`Circular token ref: ${ref}`);
  }
  const parts = ref.split(".");
  let node = dict;
  for (const p of parts) {
    node = node?.[p];
  }
  if (!node || node.$value === undefined) {
    throw new Error(`Unresolved token ref: ${ref}`);
  }
  return resolveRef(node.$value, dict, [...stack, ref]);
}

function flattenColors(dict) {
  const light = {};
  const dark = {};
  for (const [key, token] of Object.entries(dict.semantic.light)) {
    light[key] = resolveRef(token.$value, dict);
  }
  for (const [key, token] of Object.entries(dict.semantic.dark)) {
    dark[key] = resolveRef(token.$value, dict);
  }
  const gray = {};
  for (const [step, token] of Object.entries(dict.color.gray)) {
    gray[step] = token.$value;
  }
  const radius = resolveRef(dict.shape.radius.sm.$value, dict);
  const radiusCss =
    typeof radius === "object" && radius !== null
      ? `${radius.value}${radius.unit}`
      : String(radius);
  const radiusPx = Number.parseInt(radiusCss, 10);
  // 0 is a valid CORA radius. `|| 2` used to turn that zero back into 2px.
  const borderRadius = Number.isFinite(radiusPx) ? radiusPx : 2;
  return { light, dark, gray, radiusCss, borderRadius };
}

function cssBlock(selector, map) {
  const lines = Object.entries(map).map(([k, v]) => `  --${k}: ${v};`);
  return `${selector} {\n${lines.join("\n")}\n}`;
}

async function main() {
  const raw = JSON.parse(await readFile(sourcePath, "utf8"));
  const { light, dark, gray, radiusCss, borderRadius } = flattenColors(raw);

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
    // semantic callouts (grayscale base)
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

  const mui = {
    $comment: "GENERATED from tokens/tokens.json — do not edit. Run: pnpm tokens:build",
    palette: {
      mode: "light",
      primary: {
        main: light.primary,
        light: gray["600"],
        dark: gray["950"],
        contrastText: light["primary-foreground"],
      },
      secondary: {
        main: light.secondary,
        light: gray["400"],
        dark: gray["700"],
        contrastText: light["secondary-foreground"],
      },
      background: {
        default: light.background,
        paper: light.card,
      },
      text: {
        primary: light.foreground,
        secondary: light["muted-foreground"],
        disabled: gray["500"],
      },
      divider: light.border,
      error: { main: light.destructive },
      warning: { main: light.warning },
      info: { main: light.info },
      success: { main: light.success },
    },
    shape: { borderRadius },
  };

  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, "holocron-tokens.css"), css, "utf8");
  await writeFile(path.join(outDir, "mui-palette.json"), `${JSON.stringify(mui, null, 2)}\n`, "utf8");

  const webThemeDir = path.join(root, "apps/web/src/theme/generated");
  await mkdir(webThemeDir, { recursive: true });
  await writeFile(
    path.join(webThemeDir, "mui-palette.json"),
    `${JSON.stringify(mui, null, 2)}\n`,
    "utf8",
  );

  console.log("Wrote tokens/generated/holocron-tokens.css");
  console.log("Wrote tokens/generated/mui-palette.json");
  console.log("Wrote apps/web/src/theme/generated/mui-palette.json");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
