# Tokens de diseño

`tokens/tokens.json` es la fuente única de verdad para color y forma del monorepo. Hoy todo vive en **escala de grises** hasta que producto fije marca.

## Quién consume qué

| Consumidor | Artefacto generado | Uso |
| --- | --- | --- |
| Holocron (docs + diagramas Pele) | `tokens/generated/holocron-tokens.css` | Import en `style.css` → variables CSS `:root` / `.dark` |
| Material UI (`apps/web`) | `tokens/generated/mui-palette.json` | Copia en `apps/web/src/theme/generated/` → `grayscaleTheme.ts` (`createTheme`) |
| `docs.json` (acento del sitio) | Manual / alineado al build | `colors.primary` / `light` / `dark` deben coincidir con la escala |

Regenerar después de editar el JSON:

```bash
pnpm tokens:build
```

No edites a mano archivos bajo `tokens/generated/` ni `apps/web/src/theme/generated/`.

---

## Muestras de color en esta página

Holocron interpreta este Markdown como MDX. Los bloques `<Color>`, `<Color.Row>` y `<Color.Item>` son componentes del propio motor (equivalentes Mintlify): dibujan rectángulos con el `hex` o `rgba` indicado. Si cambias `tokens.json` y corres el build, actualiza también los `value` de los ítems que listan hex resueltos (o vuelve a copiarlos desde `mui-palette.json` / `holocron-tokens.css`).

---

## Escala base (`color.*` en `tokens.json`)

Referencia W3C directa en el SSOT (no pasa por `semantic`).

<Color>
  <Color.Row title="Grises">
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
  <Color.Row title="Neutros">
    <Color.Item name="white" value="#ffffff" />
    <Color.Item name="black" value="#000000" />
  </Color.Row>
</Color>

El script `scripts/tokens/build.mjs` usa `color.gray.*` para tonos `light` / `dark` de `primary` y `secondary` en MUI, y `color.gray.500` para `text.disabled`.

---

## Semánticos Holocron (`semantic.light` / `semantic.dark`)

Cada clave apunta a un token base con referencias `{color.gray.N}`. Tras el build quedan como variables CSS (prefijo `--`).

### Tema claro (`:root`)

| Token SSOT | Variable CSS | Hex resuelto |
| --- | --- | --- |
| `semantic.light.background` | `--background` | `#f5f5f5` |
| `semantic.light.foreground` | `--foreground` | `#212121` |
| `semantic.light.card` | `--card` | `#ffffff` |
| `semantic.light.card-foreground` | `--card-foreground` | `#212121` |
| `semantic.light.primary` | `--primary` | `#424242` |
| `semantic.light.primary-foreground` | `--primary-foreground` | `#ffffff` |
| `semantic.light.secondary` | `--secondary` | `#757575` |
| `semantic.light.secondary-foreground` | `--secondary-foreground` | `#ffffff` |
| `semantic.light.muted` | `--muted` | `#eeeeee` |
| `semantic.light.muted-foreground` | `--muted-foreground` | `#616161` |
| `semantic.light.accent` | `--accent` | `#eeeeee` |
| `semantic.light.accent-foreground` | `--accent-foreground` | `#212121` |
| `semantic.light.border` | `--border` | `#e0e0e0` |
| `semantic.light.border-subtle` | `--border-subtle` | `#eeeeee` |
| `semantic.light.destructive` | `--red` (callout) | `#616161` |
| `semantic.light.warning` | `--yellow` / `--orange` | `#757575` |
| `semantic.light.info` | `--blue` | `#9e9e9e` |
| `semantic.light.success` | `--green` | `#424242` |

<Color>
  <Color.Row title="Semánticos · claro">
    <Color.Item name="background" value="#f5f5f5" />
    <Color.Item name="foreground" value="#212121" />
    <Color.Item name="card" value="#ffffff" />
    <Color.Item name="primary" value="#424242" />
    <Color.Item name="secondary" value="#757575" />
    <Color.Item name="muted" value="#eeeeee" />
    <Color.Item name="border" value="#e0e0e0" />
    <Color.Item name="destructive" value="#616161" />
    <Color.Item name="warning" value="#757575" />
    <Color.Item name="info" value="#9e9e9e" />
    <Color.Item name="success" value="#424242" />
  </Color.Row>
</Color>

### Tema oscuro (`.dark`)

<Color>
  <Color.Row title="Semánticos · oscuro">
    <Color.Item name="background" value="#1b1b1b" />
    <Color.Item name="foreground" value="#f5f5f5" />
    <Color.Item name="card" value="#212121" />
    <Color.Item name="primary" value="#bdbdbd" />
    <Color.Item name="secondary" value="#9e9e9e" />
    <Color.Item name="border" value="#616161" />
  </Color.Row>
</Color>

(Los hex de la fila oscura salen de `tokens/generated/holocron-tokens.css` bloque `.dark`.)

---

## Superficie completa de paleta MUI

`apps/web/src/theme/grayscaleTheme.ts` hace `createTheme({ palette: …, shape: … })` con el JSON generado. La tabla siguiente es el contrato del monorepo: cada clave que Material UI espera en `PaletteOptions`, de dónde sale hoy y qué token SSOT debería gobernarla cuando tengamos marca.

### `palette.mode` y `shape`

| Clave MUI | Valor actual | Origen SSOT |
| --- | --- | --- |
| `palette.mode` | `light` | Fijado en `build.mjs` (tema oscuro MUI: pendiente) |
| `shape.borderRadius` | `2` | `shape.radius.sm` en `tokens.json` |

### `primary` y `secondary`

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `primary.main` | `#424242` | `semantic.light.primary` |
| `primary.light` | `#757575` | `color.gray.600` |
| `primary.dark` | `#1b1b1b` | `color.gray.950` |
| `primary.contrastText` | `#ffffff` | `semantic.light.primary-foreground` |
| `secondary.main` | `#757575` | `semantic.light.secondary` |
| `secondary.light` | `#bdbdbd` | `color.gray.400` |
| `secondary.dark` | `#616161` | `color.gray.700` |
| `secondary.contrastText` | `#ffffff` | `semantic.light.secondary-foreground` |

<Color>
  <Color.Row title="MUI · primary">
    <Color.Item name="main" value="#424242" />
    <Color.Item name="light" value="#757575" />
    <Color.Item name="dark" value="#1b1b1b" />
    <Color.Item name="contrastText" value="#ffffff" />
  </Color.Row>
  <Color.Row title="MUI · secondary">
    <Color.Item name="main" value="#757575" />
    <Color.Item name="light" value="#bdbdbd" />
    <Color.Item name="dark" value="#616161" />
    <Color.Item name="contrastText" value="#ffffff" />
  </Color.Row>
</Color>

### Estados semánticos (`error`, `warning`, `info`, `success`)

Solo definimos `main` en el generador; MUI puede derivar `light` / `dark` / `contrastText` con `augmentColor` si más adelante ampliamos el build.

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `error.main` | `#616161` | `semantic.light.destructive` |
| `warning.main` | `#757575` | `semantic.light.warning` |
| `info.main` | `#9e9e9e` | `semantic.light.info` |
| `success.main` | `#424242` | `semantic.light.success` |

<Color>
  <Color.Row title="MUI · feedback">
    <Color.Item name="error.main" value="#616161" />
    <Color.Item name="warning.main" value="#757575" />
    <Color.Item name="info.main" value="#9e9e9e" />
    <Color.Item name="success.main" value="#424242" />
  </Color.Row>
</Color>

### `background`, `text`, `divider`

| Clave MUI | Hex | Token SSOT |
| --- | --- | --- |
| `background.default` | `#f5f5f5` | `semantic.light.background` |
| `background.paper` | `#ffffff` | `semantic.light.card` |
| `text.primary` | `#212121` | `semantic.light.foreground` |
| `text.secondary` | `#616161` | `semantic.light.muted-foreground` |
| `text.disabled` | `#9e9e9e` | `color.gray.500` |
| `divider` | `#e0e0e0` | `semantic.light.border` |

<Color>
  <Color.Row title="MUI · fondo y texto">
    <Color.Item name="background.default" value="#f5f5f5" />
    <Color.Item name="background.paper" value="#ffffff" />
    <Color.Item name="text.primary" value="#212121" />
    <Color.Item name="text.secondary" value="#616161" />
    <Color.Item name="text.disabled" value="#9e9e9e" />
    <Color.Item name="divider" value="#e0e0e0" />
  </Color.Row>
</Color>

### `action` (interacción)

**No** están en `tokens/tokens.json` ni en `mui-palette.json`. `createTheme` los rellena con los defaults de Material UI (modo claro). El monorepo debe asumir estas claves existen en runtime; cuando queramos control total, habrá que extender `build.mjs` y el SSOT.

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

## Mapa mental SSOT → MUI

```mermaid
flowchart LR
  JSON["tokens/tokens.json"]
  BUILD["pnpm tokens:build"]
  CSS["holocron-tokens.css"]
  MUI["mui-palette.json"]
  WEB["grayscaleTheme.ts"]
  DOC["style.css + Holocron"]

  JSON --> BUILD
  BUILD --> CSS
  BUILD --> MUI
  MUI --> WEB
  CSS --> DOC
```

`semantic.light.*` concentra la mayoría de decisiones de producto; `color.gray.*` aporta la rampa y los extremos de `primary`/`secondary`; `action.*` queda fuera del SSOT hasta el siguiente corte de diseño.

---

## Próximo paso (marca)

Cuando existan colores de marca, se sustituyen referencias en `semantic.light` / `semantic.dark` (y opcionalmente ramas `color.brand.*`), se corre `pnpm tokens:build` y se revisan esta página y `docs.json` → `colors`.