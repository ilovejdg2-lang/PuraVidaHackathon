/**
 * Shared token helpers for the SSOT pipeline.
 * SSOT: design/tokens.json (W3C design tokens). Estos helpers los usan
 * `build.mjs` (CSS transitorio de Holocron + README), `build-readme.mjs` y
 * `check.mjs` (validación CI). Se mantienen sin efectos secundarios: sin
 * escritura fs, sin console.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const sourcePath = path.join(root, "design/tokens.json");
export const readmePath = path.join(root, "design/README.md");

/** Resolve a W3C `{a.b.c}` reference to its concrete value (recursively). */
export function resolveRef(value, dict, stack = []) {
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

/**
 * Flatten the SSOT into concrete light/dark/gray maps plus border radius.
 */
export function flattenColors(dict) {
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
  const brand = {};
  for (const [step, token] of Object.entries(dict.color.brand ?? {})) {
    brand[step] = token.$value;
  }
  const radius = resolveRef(dict.shape.radius.sm.$value, dict);
  const radiusCss =
    typeof radius === "object" && radius !== null
      ? `${radius.value}${radius.unit}`
      : String(radius);
  const radiusPx = Number.parseInt(radiusCss, 10);
  const borderRadius = Number.isFinite(radiusPx) ? radiusPx : 2;
  return { light, dark, gray, brand, radiusCss, borderRadius };
}

/** Compute the canonical MUI palette + shape object (same as the old build). */
export function computeMuiPalette(dict) {
  const { light, dark, gray, borderRadius } = flattenColors(dict);
  void dark;
  return {
    $comment: "GENERATED from design/tokens.json — do not edit.",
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
}

/** Render the Holocron CSS (light/dark) from a flattened dict. */
export function renderHolocronCss(raw) {
  const { light, dark, gray, radiusCss } = flattenColors(raw);
  void gray;

  const map = {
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
    blue: light.info,
    green: light.success,
    yellow: light.warning,
    orange: light.warning,
    red: light.destructive,
    purple: light.secondary,
  };
  const darkMap = {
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

  const rootLines = Object.entries({ ...map, radius: radiusCss, "radius-sm": radiusCss })
    .map(([k, v]) => `  --${k}: ${v};`)
    .join("\n");
  const darkLines = Object.entries(darkMap)
    .map(([k, v]) => `  --${k}: ${v};`)
    .join("\n");

  return `/* GENERATED from design/tokens.json — do not edit. Run: pnpm tokens:build */
:root {
${rootLines}
}

.dark {
${darkLines}
}
`;
}
