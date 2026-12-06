---
rendering: static
title: Tokens de diseño
description: Fuente única de verdad (SSOT) — paleta CORA y forma del monorepo.
---

# Tokens de diseño

`tokens/tokens.json` es la **fuente única de verdad (SSOT)** para color y forma del monorepo.
La paleta activa es **CORA** (`color.brand.*`). Nada de lo que se muestra o se consume se
escribe a mano: todo se deriva del JSON por `pnpm tokens:build`.

## Quién consume qué

| Consumidor | Artefacto generado | Uso |
| --- | --- | --- |
| Holocron (docs + diagramas Pele) | `tokens/generated/holocron-tokens.css` | Import en `style.css` → variables CSS `:root` / `.dark` |
| Material UI (`apps/web`) | `tokens/generated/mui-palette.json` | Copia en `apps/web/src/theme/generated/` → `brandedTheme.ts` (`createTheme`) |
| `docs.json` (acento del sitio) | Manual / derivado del build | `colors.primary` / `light` / `dark` deben coincidir con la escala |
| Documentación de tokens | `tokens/README.md` | Regenerado por `scripts/tokens/build-readme.mjs` — no editar a mano |

Regenerar después de editar el JSON:

```bash
pnpm tokens:build   # css + mui-palette + README
# o solo el README:
pnpm tokens:readme
```

**Prohibido** editar a mano:
- `tokens/generated/*`
- `apps/web/src/theme/generated/*`
- los valores de color y hex de `tokens/README.md`

Si cambiás un color/tipografía: actualizá `tokens.json`, corré `pnpm tokens:build`, y commité
los artefactos regenerados en el mismo PR.

---

## Muestras de color en esta página

Holocron interpreta este Markdown como MDX. Los bloques `<Color>`, `<Color.Row>` y
`<Color.Item>` son componentes del propio motor (equivalentes Mintlify): dibujan rectángulos con
el `hex` o `rgba` indicado. El script `build-readme.mjs` regenera estos bloques desde
`tokens.json`, así que siempre muestran los valores reales.

---

## Marca CORA (`color.brand.*`)

La paleta activa del monorepo es **CORA**. Se define directamente en el SSOT bajo
`color.brand.*` y alimenta todos los semánticos de abajo (`semantic.light.*` /
`semantic.dark.*`): nada de lo que se muestra o consume se escribe a mano.

<Color>
  <Color.Row title="Paleta CORA">
    <Color.Item name="terracota" value="#ff6743" />
    <Color.Item name="marfil" value="#efefe7" />
    <Color.Item name="negro" value="#191919" />
    <Color.Item name="arcilla" value="#bd4831" />
    <Color.Item name="blanco-calido" value="#f9f8f3" />
    <Color.Item name="borde" value="#cec9bb" />
    <Color.Item name="texto-suave" value="#554d42" />
    <Color.Item name="arena" value="#dedacb" />
    <Color.Item name="durazno" value="#e5cfbe" />
    <Color.Item name="agua" value="#ced9d5" />
  </Color.Row>
</Color>

La paleta CORA alimenta los semánticos Holocron y el tema MUI activo (`brandedTheme.ts`).
Los semánticos resueltos se despliegan más abajo; la escala de grises queda como referencia
W3C secundaria más adelante.

---

## Semánticos Holocron (`semantic.light` / `semantic.dark`)

Cada clave apunta a un token base con referencias `{color.brand.*}`. Tras el build quedan como
variables CSS (prefijo `--`).

### Tema claro (`:root`)

| Token SSOT | Variable CSS | Hex resuelto |
| --- | --- | --- |
| `semantic.*.background` | `--background` | `#efefe7` |
| `semantic.*.foreground` | `--foreground` | `#191919` |
| `semantic.*.card` | `--card` | `#f9f8f3` |
| `semantic.*.card-foreground` | `--card-foreground` | `#191919` |
| `semantic.*.primary` | `--primary` | `#ff6743` |
| `semantic.*.primary-foreground` | `--primary-foreground` | `#191919` |
| `semantic.*.secondary` | `--secondary` | `#bd4831` |
| `semantic.*.secondary-foreground` | `--secondary-foreground` | `#f9f8f3` |
| `semantic.*.muted` | `--muted` | `#dedacb` |
| `semantic.*.muted-foreground` | `--muted-foreground` | `#554d42` |
| `semantic.*.accent` | `--accent` | `#ff6743` |
| `semantic.*.accent-foreground` | `--accent-foreground` | `#191919` |
| `semantic.*.border` | `--border` | `#cec9bb` |
| `semantic.*.border-subtle` | `--border-subtle` | `#dedacb` |
| `semantic.*.destructive` | `--destructive` | `#bd4831` |
| `semantic.*.warning` | `--warning` | `#ff6743` |
| `semantic.*.info` | `--info` | `#554d42` |
| `semantic.*.success` | `--success` | `#191919` |

<Color>
  <Color.Row title="Semánticos · claro">
    <Color.Item name="background" value="#efefe7" />
    <Color.Item name="foreground" value="#191919" />
    <Color.Item name="card" value="#f9f8f3" />
    <Color.Item name="card-foreground" value="#191919" />
    <Color.Item name="primary" value="#ff6743" />
    <Color.Item name="primary-foreground" value="#191919" />
    <Color.Item name="secondary" value="#bd4831" />
    <Color.Item name="secondary-foreground" value="#f9f8f3" />
    <Color.Item name="muted" value="#dedacb" />
    <Color.Item name="muted-foreground" value="#554d42" />
    <Color.Item name="accent" value="#ff6743" />
    <Color.Item name="accent-foreground" value="#191919" />
    <Color.Item name="border" value="#cec9bb" />
    <Color.Item name="border-subtle" value="#dedacb" />
    <Color.Item name="destructive" value="#bd4831" />
    <Color.Item name="warning" value="#ff6743" />
    <Color.Item name="info" value="#554d42" />
    <Color.Item name="success" value="#191919" />
  </Color.Row>
</Color>

### Tema oscuro (`.dark`)

| Token SSOT | Variable CSS | Hex resuelto |
| --- | --- | --- |
| `semantic.*.background` | `--background` | `#191919` |
| `semantic.*.foreground` | `--foreground` | `#f9f8f3` |
| `semantic.*.card` | `--card` | `#191919` |
| `semantic.*.card-foreground` | `--card-foreground` | `#f9f8f3` |
| `semantic.*.primary` | `--primary` | `#ff6743` |
| `semantic.*.primary-foreground` | `--primary-foreground` | `#191919` |
| `semantic.*.secondary` | `--secondary` | `#bd4831` |
| `semantic.*.secondary-foreground` | `--secondary-foreground` | `#f9f8f3` |
| `semantic.*.muted` | `--muted` | `#191919` |
| `semantic.*.muted-foreground` | `--muted-foreground` | `#cec9bb` |
| `semantic.*.accent` | `--accent` | `#ff6743` |
| `semantic.*.accent-foreground` | `--accent-foreground` | `#191919` |
| `semantic.*.border` | `--border` | `#bd4831` |
| `semantic.*.border-subtle` | `--border-subtle` | `#554d42` |
| `semantic.*.destructive` | `--destructive` | `#ff6743` |
| `semantic.*.warning` | `--warning` | `#bd4831` |
| `semantic.*.info` | `--info` | `#cec9bb` |
| `semantic.*.success` | `--success` | `#f9f8f3` |

<Color>
  <Color.Row title="Semánticos · oscuro">
    <Color.Item name="background" value="#191919" />
    <Color.Item name="foreground" value="#f9f8f3" />
    <Color.Item name="card" value="#191919" />
    <Color.Item name="card-foreground" value="#f9f8f3" />
    <Color.Item name="primary" value="#ff6743" />
    <Color.Item name="primary-foreground" value="#191919" />
    <Color.Item name="secondary" value="#bd4831" />
    <Color.Item name="secondary-foreground" value="#f9f8f3" />
    <Color.Item name="muted" value="#191919" />
    <Color.Item name="muted-foreground" value="#cec9bb" />
    <Color.Item name="accent" value="#ff6743" />
    <Color.Item name="accent-foreground" value="#191919" />
    <Color.Item name="border" value="#bd4831" />
    <Color.Item name="border-subtle" value="#554d42" />
    <Color.Item name="destructive" value="#ff6743" />
    <Color.Item name="warning" value="#bd4831" />
    <Color.Item name="info" value="#cec9bb" />
    <Color.Item name="success" value="#f9f8f3" />
  </Color.Row>
</Color>

---

## Escala de grises (`color.gray.*`)

Referencia W3C directa en el SSOT (no pasa por `semantic`). Rampa conservada por
compatibilidad (`primary`/`secondary` extremos, `text.disabled`).

<Color>
  <Color.Row title="Grises (rampa conservada)">
    <Color.Item name="gray.50" value="#fafafa" />
    <Color.Item name="gray.100" value="#f5f5f5" />
    <Color.Item name="gray.200" value="#eeeeee" />
    <Color.Item name="gray.300" value="#e0e0e0" />
    <Color.Item name="gray.400" value="#bdbdbd" />
    <Color.Item name="gray.500" value="#9e9e9e" />
    <Color.Item name="gray.600" value="#757575" />
    <Color.Item name="gray.700" value="#616161" />
    <Color.Item name="gray.800" value="#424242" />
    <Color.Item name="gray.900" value="#212121" />
    <Color.Item name="gray.950" value="#1b1b1b" />
  </Color.Row>
</Color>

<Color>
  <Color.Row title="Neutros">
    <Color.Item name="white" value="#ffffff" />
    <Color.Item name="black" value="#000000" />
  </Color.Row>
</Color>

El script `scripts/tokens/build.mjs` usa `color.gray.*` para los tonos `light` / `dark` de
`primary` y `secondary` en MUI, y `color.gray.500` para `text.disabled`.

---

## Superficie completa de paleta MUI

`apps/web/src/theme/brandedTheme.ts` hace `createTheme({ palette: …, shape: … })` con el JSON generado.
La tabla siguiente es el contrato del monorepo: cada clave que Material UI espera en `PaletteOptions`,
de dónde sale hoy y qué token SSOT la gobierna.

### `palette.mode` y `shape`

| Clave MUI | Valor actual | Origen SSOT |
| --- | --- | --- |
| `palette.mode` | `light` | Fijado en `build.mjs` (tema oscuro MUI: pendiente) |
| `shape.borderRadius` | `0` | `shape.radius.sm` en `tokens.json` |

### `primary` y `secondary`

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `primary.main` | `#ff6743` | `semantic.light.primary` |
| `primary.light` | `#757575` | `color.gray.600` |
| `primary.dark` | `#1b1b1b` | `color.gray.950` |
| `primary.contrastText` | `#191919` | `semantic.light.primary-foreground` |

<Color>
  <Color.Row title="MUI · primary">
    <Color.Item name="main" value="#ff6743" />
    <Color.Item name="light" value="#757575" />
    <Color.Item name="dark" value="#1b1b1b" />
    <Color.Item name="contrastText" value="#191919" />
  </Color.Row>
</Color>

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `secondary.main` | `#bd4831` | `semantic.light.secondary` |
| `secondary.light` | `#bdbdbd` | `color.gray.400` |
| `secondary.dark` | `#616161` | `color.gray.700` |
| `secondary.contrastText` | `#f9f8f3` | `semantic.light.secondary-foreground` |

<Color>
  <Color.Row title="MUI · secondary">
    <Color.Item name="main" value="#bd4831" />
    <Color.Item name="light" value="#bdbdbd" />
    <Color.Item name="dark" value="#616161" />
    <Color.Item name="contrastText" value="#f9f8f3" />
  </Color.Row>
</Color>

### Estados semánticos (`error`, `warning`, `info`, `success`)

Solo definimos `main` en el generador; MUI puede derivar `light` / `dark` / `contrastText` con
`augmentColor` si más adelante ampliamos el build.

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `error.main` | `#bd4831` | `semantic.light.destructive` |
| `warning.main` | `#ff6743` | `semantic.light.warning` |
| `info.main` | `#554d42` | `semantic.light.info` |
| `success.main` | `#191919` | `semantic.light.success` |

<Color>
  <Color.Row title="MUI · feedback">
    <Color.Item name="error.main" value="#bd4831" />
    <Color.Item name="warning.main" value="#ff6743" />
    <Color.Item name="info.main" value="#554d42" />
    <Color.Item name="success.main" value="#191919" />
  </Color.Row>
</Color>

### `background`, `text`, `divider`

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `background.default` | `#efefe7` | `semantic.light.background` |
| `background.paper` | `#f9f8f3` | `semantic.light.card` |
| `text.primary` | `#191919` | `semantic.light.foreground` |
| `text.secondary` | `#554d42` | `semantic.light.muted-foreground` |
| `text.disabled` | `#9e9e9e` | `color.gray.500` |
| `divider` | `#cec9bb` | `semantic.light.border` |

<Color>
  <Color.Row title="MUI · fondo y texto">
    <Color.Item name="background.default" value="#efefe7" />
    <Color.Item name="background.paper" value="#f9f8f3" />
    <Color.Item name="text.primary" value="#191919" />
    <Color.Item name="text.secondary" value="#554d42" />
    <Color.Item name="text.disabled" value="#9e9e9e" />
    <Color.Item name="divider" value="#cec9bb" />
  </Color.Row>
</Color>

### `action` (interacción)

**No** están en `tokens/tokens.json` ni en `mui-palette.json`. `createTheme` los rellena con los
defaults de Material UI (modo claro). El monorepo debe asumir estas claves existen en runtime; cuando
queramos control total, habrá que extender `build.mjs` y el SSOT.

| Clave MUI | Valor (tema actual) | Token SSOT hoy |
| --- | --- | --- |
| `action.active` | `rgba(0, 0, 0, 0.54)` | — (default MUI) |
| `action.hover` | `rgba(0, 0, 0, 0.04)` | — |
| `action.selected` | `rgba(0, 0, 0, 0.08)` | — |
| `action.disabled` | `rgba(0, 0, 0, 0.26)` | — |
| `action.disabledBackground` | `rgba(0, 0, 0, 0.12)` | — |
| `action.focus` | `rgba(0, 0, 0, 0.12)` | — |

<Color>
  <Color.Row title="MUI · action (defaults)">
    <Color.Item name="hover" value="rgba(0, 0, 0, 0.04)" />
    <Color.Item name="selected" value="rgba(0, 0, 0, 0.08)" />
    <Color.Item name="disabled" value="rgba(0, 0, 0, 0.26)" />
    <Color.Item name="disabledBackground" value="rgba(0, 0, 0, 0.12)" />
    <Color.Item name="focus" value="rgba(0, 0, 0, 0.12)" />
    <Color.Item name="active" value="rgba(0, 0, 0, 0.54)" />
  </Color.Row>
</Color>

### `common` y `grey`

| Clave MUI | Origen |
| --- | --- |
| `common.black` / `common.white` | Defaults MUI (`#000` / `#fff`); coinciden con `color.black` / `color.white` del SSOT |
| `grey.50` … `grey.900` | Defaults MUI; **deben** mantenerse alineados con `color.gray.*` (hoy coinciden en 50–900) |
| `grey.A100` … `A700` | Solo MUI (acentos Material); sin token SSOT todavía |

---

## Temas del monorepo

| Tema | Archivo | Estado |
| --- | --- | --- |
| `grayscaleTheme` | `apps/web/src/theme/grayscaleTheme.ts` | **Histórico** (pre-CORA). Se conserva intacto por referencia y compatibilidad. |
| `brandedTheme` | `apps/web/src/theme/brandedTheme.ts` | **Activo** — CORA (terracota/marfil, Anton + Inter, borderRadius 0, botones planos). Usado por `AppProviders.tsx`. |

---

## Mapa mental SSOT → consumidores

```mermaid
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
```

`semantic.light.*` concentra la mayoría de decisiones de producto; `color.brand.*` aporta la paleta
CORA; `color.gray.*` aporta la rampa y los extremos de `primary`/`secondary`; `action.*` queda fuera
del SSOT hasta el siguiente corte de diseño.

---

## El guard SSOT (`pnpm tokens:check`)

`scripts/tokens/check.mjs` valida en CI (y en `prebuild`/`predev`) que la cascada no se rompa:
- **Prohibido** hardcodear hex en `apps/web/src` / `apps/web/app` fuera de `tokens/generated/`,
  `apps/web/src/theme/generated/` y las excepciones justificadas documentadas en el propio check.
- `docs.json` → `colors` debe coincidir con los valores resueltos de tokens.
- `tokens/README.md` debe estar sincronizado con el JSON (se regenera en memoria y se compara).

Excepciones justificadas (no son marca, sino contraste funcional / assets externos):
- QR y etiquetas de impresión (`QrLabel.tsx`, `LabelsPrintView.tsx`, `History.tsx`): monocromo de alto contraste (`#000`, `#fff`, grises neutros).
- Logo SVG de Google en `AuthScreen.tsx`: colores oficiales de marca del proveedor de identidad.
- Panel oscuro de billetera en `account.tsx`: variante de superficie `#303030` (gris intermedio sin tokenizar todavía).
- Filtros de mapa con color geográfico `#CED9D5` (agua CORA) en `EmergenciesMap.tsx` / `mapa/page.tsx`.
