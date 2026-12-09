/**
 * Derivación del tema MUI del pitch desde el SSOT `design/tokens.json`.
 *
 * Réplica deliberada de `apps/web/src/theme/fromTokens.ts`: la presentación es
 * otro consumidor del design system, no un tema aparte. Si el SSOT cambia, el
 * deck cambia con él (sin hex a mano en el deck).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import tokens from "../../../design/tokens.json";

type Dict = Record<string, any>;

function resolveRef(value: unknown, dict: Dict, stack: string[] = []): unknown {
  if (typeof value !== "string" || !value.startsWith("{") || !value.endsWith("}")) {
    return value;
  }
  const ref = value.slice(1, -1);
  if (stack.includes(ref)) {
    throw new Error(`Circular token ref: ${ref}`);
  }
  let node: any = dict;
  for (const p of ref.split(".")) {
    node = node?.[p];
  }
  if (!node || node.$value === undefined) {
    throw new Error(`Unresolved token ref: ${ref}`);
  }
  return resolveRef(node.$value, dict, [...stack, ref]);
}

function flatten() {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [k, t] of Object.entries(tokens.semantic.light)) {
    light[k] = String(resolveRef((t as any).$value, tokens as Dict));
  }
  for (const [k, t] of Object.entries(tokens.semantic.dark)) {
    dark[k] = String(resolveRef((t as any).$value, tokens as Dict));
  }
  const gray: Record<string, string> = {};
  for (const [step, t] of Object.entries(tokens.color.gray)) {
    gray[step] = String((t as any).$value);
  }
  const brandToken = (tokens as Dict).color.brand as Record<string, { $value: string }>;
  const brand: Record<string, string> = {};
  for (const [k, t] of Object.entries(brandToken)) {
    brand[k] = String(t.$value);
  }
  const radius = String(resolveRef(tokens.shape.radius.sm.$value, tokens as Dict));
  const radiusPx = Number.parseInt(radius, 10);
  return { light, dark, gray, brand, borderRadius: Number.isFinite(radiusPx) ? radiusPx : 0 };
}

const flat = flatten();

export const tonal = {
  terracota: flat.brand.terracota,
  marfil: flat.brand.marfil,
  negro: flat.brand.negro,
  arcilla: flat.brand.arcilla,
  blancoCalido: flat.brand["blanco-calido"],
  borde: flat.brand.borde,
  textoSuave: flat.brand["texto-suave"],
  arena: flat.brand.arena,
  durazno: flat.brand.durazno,
  agua: flat.brand.agua,
} as const;

export const palette = {
  mode: "light" as const,
  primary: {
    main: flat.light.primary,
    light: flat.gray["600"],
    dark: flat.gray["950"],
    contrastText: flat.light["primary-foreground"],
  },
  secondary: {
    main: flat.light.secondary,
    light: flat.gray["400"],
    dark: flat.gray["700"],
    contrastText: flat.light["secondary-foreground"],
  },
  background: { default: flat.light.background, paper: flat.light.card },
  text: {
    primary: flat.light.foreground,
    secondary: flat.light["muted-foreground"],
    disabled: flat.gray["500"],
  },
  divider: flat.light.border,
  error: { main: flat.light.destructive },
  warning: { main: flat.light.warning },
  info: { main: flat.light.info },
  success: { main: flat.light.success },
  /** Tonos CORA expuestos como roles: `bgcolor: "tonal.agua"`. */
  tonal,
};

export const borderRadius = flat.borderRadius;
