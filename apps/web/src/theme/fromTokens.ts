/**
 * Derivación de la paleta MUI directamente desde el SSOT `design/tokens.json`.
 *
 * Reemplaza al artefacto generado `apps/web/src/theme/generated/mui-palette.json`
 * (eliminado): la web ya no depende de un JSON commiteado, sino que lee la
 * fuente única de verdad. Este módulo es la contraparte TS de
 * `scripts/tokens/lib.mjs` → `computeMuiPalette`.
 *
 * El recorrido recursivo de un JSON W3C de tokens usa `Record<string, any>` de
 * forma intencional (desconocido en runtime); se deshabilita la regla en este
 * archivo.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import tokens from '@tokens/tokens.json';

type Dict = Record<string, any>;

function resolveRef(value: unknown, dict: Dict, stack: string[] = []): unknown {
  if (typeof value !== 'string' || !value.startsWith('{') || !value.endsWith('}')) {
    return value;
  }
  const ref = value.slice(1, -1);
  if (stack.includes(ref)) {
    throw new Error(`Circular token ref: ${ref}`);
  }
  let node: any = dict;
  for (const p of ref.split('.')) {
    node = node?.[p];
  }
  if (!node || node.$value === undefined) {
    throw new Error(`Unresolved token ref: ${ref}`);
  }
  return resolveRef(node.$value, dict, [...stack, ref]);
}

function flattenColors(dict: Dict) {
  const light: Record<string, string> = {};
  const dark: Record<string, string> = {};
  for (const [k, t] of Object.entries(dict.semantic.light)) {
    light[k] = String(resolveRef((t as any).$value, dict));
  }
  for (const [k, t] of Object.entries(dict.semantic.dark)) {
    dark[k] = String(resolveRef((t as any).$value, dict));
  }
  const gray: Record<string, string> = {};
  for (const [step, t] of Object.entries(dict.color.gray)) {
    gray[step] = String((t as any).$value);
  }
  const radius = String(resolveRef(dict.shape.radius.sm.$value, dict));
  const radiusPx = Number.parseInt(radius, 10);
  const borderRadius = Number.isFinite(radiusPx) ? radiusPx : 2;
  return { light, dark, gray, borderRadius };
}

export function computeMuiPalette(dict: Dict) {
  const { light, dark, gray, borderRadius } = flattenColors(dict);
  void dark;
  return {
    palette: {
      mode: 'light',
      primary: {
        main: light.primary,
        light: gray['600'],
        dark: gray['950'],
        contrastText: light['primary-foreground'],
      },
      secondary: {
        main: light.secondary,
        light: gray['400'],
        dark: gray['700'],
        contrastText: light['secondary-foreground'],
      },
      background: { default: light.background, paper: light.card },
      text: {
        primary: light.foreground,
        secondary: light['muted-foreground'],
        disabled: gray['500'],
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

export const muiPalette = computeMuiPalette(tokens as Dict);
