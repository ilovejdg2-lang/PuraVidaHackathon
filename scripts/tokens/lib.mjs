/**
 * Shared token helpers for the SSOT pipeline.
 * SSOT: tokens/tokens.json (W3C design tokens). These helpers are used by
 * `build.mjs` (CSS + MUI JSON), `build-readme.mjs` (README) and `check.mjs`
 * (CI validation). Keep them side-effect free: no fs writes, no console.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const sourcePath = path.join(root, "tokens/tokens.json");
export const outDir = path.join(root, "tokens/generated");
export const webThemeDir = path.join(root, "apps/web/src/theme/generated");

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
 * Mirrors the canonical pipeline used by build.mjs.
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

/** Compute the canonical MUI palette + shape object (same as build.mjs). */
export function computeMuiPalette(dict) {
  const { light, dark, gray, borderRadius } = flattenColors(dict);
  void dark;
  return {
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
}
