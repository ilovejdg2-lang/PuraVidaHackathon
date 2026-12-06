## Why

Angie Alpizar introdujo una marca **CORA** en `apps/web` (PR #38): paleta tonal (`color.brand.*`), tipografías Anton (títulos) e Inter (UI), tema activo `brandedTheme.ts`, y assets de marca. El cambio quedó mergeado a `main` y documentado como SSOT de tokens. Sin embargo, el diseño **no está estandarizado en un sistema de componentes reproducible**: el repo no tiene Storybook, no hay inventario codificado de componentes según una taxonomía atomic, ni una forma de validar visual/funcionalmente la marca. Esto genera riesgo de drift (componentes que no siguen la paleta CORA, títulos de stories inexistentes, sin cobertura de interacción o e2e).

## What Changes

- **Documentar el branding CORA** como base establecida (paleta, tipografías, tema, tokens SSOT) en el change.
- **Estandarizar el diseño con Storybook** usando los comandos del `atomic-design-toolkit`:
  - `/atomic-design-toolkit:storybook-setup` — bootstrap de Storybook con taxonomía atomic pillar-first, tokens como SSOT y enforcement de título.
  - `/atomic-design-toolkit:storybook-audit` — cobertura de stories por pillar.
  - `/atomic-design-toolkit:generate <feature> :vite` — generar jerarquía (atoms/molecules/organisms/templates) reproducible.
  - `/atomic-design-toolkit:audit :vite :report` — inventario de componentes + gap de design system.
  - `/atomic-design-toolkit:tokens-consolidate` — asegurar que la paleta CORA sea la única fuente.
- **Validación funcional**: interaction testing de Storybook (play functions) + test runner (Playwright) + integración con Playwright para e2e y codegen.
- **Branding CORA en docs**: el site de docs (`docs.json`) pasa a identidad CORA — `name: "CORA"` y description alineada; el mark del colibrí (`apps/web/public/brand/hummingbird-black.png`) se incorpora al site de docs (vía el componente `SidebarBanner` de Holocron con `imageUrl`, o `logo` en `docs.json`, cuando el site quede conectado).
- **Enforcement de git workflow**: infraestructura de hooks (`.githooks/` + script central `guard-merged-branch.sh`) que aborta commits/pushes en `main`/`dev` o en ramas ya mergeadas a `dev`, con recordatorios `post-merge`/`post-checkout` y activación documentada en `AGENTS.md`.

## Capabilities

### New Capabilities

- `design-system-storybook`: Storybook configurado con taxonomía atomic pillar-first, tokens CORA como SSOT, stories por componente, y enforcement de título (`<Pillar>/<AtomicLevel>/<Component>`).
- `git-workflow-enforcement`: hooks que abortan trabajo en ramas protegidas (`main`/`dev`) o ya mergeadas a `dev`, y recuerdan limpiar ramas mergeadas; activación `git config core.hooksPath .githooks` documentada en `AGENTS.md`.

### New Capabilities

- `branding-cora`: documenta y consolida la marca CORA como base del design system (paleta `color.brand.*`, tipografías Anton/Inter, `brandedTheme.ts`, `grayscaleTheme.ts` histórico, tokens SSOT), e incluye identidad CORA en el site de docs (`docs.json`).

## Impact

No cambia el comportamiento en runtime de la app. Añade infraestructura de desarrollo/validación (Storybook, tests de interacción, e2e de Playwright, scripts del toolkit). La paleta CORA ya es el SSOT en `tokens.json`; este change la hace también la fuente del design system de componentes. `grayscaleTheme.ts` se conserva como histórico.
