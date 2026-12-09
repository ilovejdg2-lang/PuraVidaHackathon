## 1. Propuesta y base

- [x] 1.1 Crear el cambio OpenSpec `branding-cora-storybook-standardization` (proposal, design, specs, tasks).

## 2. Documentar branding CORA (capability `branding-cora`)

- [ ] 2.1 Registrar el estado del branding CORA (paleta `color.brand.*`, Anton/Inter, `brandedTheme.ts` activo, `grayscaleTheme.ts` histórico, assets de marca).
- [ ] 2.2 Verificar que `tokens.json` es el SSOT y que `pnpm tokens:build` regenera los consumidores (css/json/README) sin drift.

## 3. Setup de Storybook con atomic-design-toolkit

- [ ] 3.1 Ejecutar `/atomic-design-toolkit:storybook-setup` en `apps/web` (bootstrap o realineación; taxonomía atomic pillar-first).
- [ ] 3.2 Crear/alinear `.atomic-design-rules.json` (pillars + atomic levels) y `storySort.order`.
- [ ] 3.3 Authorar Foundations stories (`Platform/Foundations/Colors|Typography|Spacing|Radius`) renderizando los tokens CORA reales desde `brandedTheme.ts`.
- [ ] 3.4 Configurar enforcement de título de stories (hook/CI preparado; decisión humana para activar).

## 4. Inventario y cobertura incremental

- [ ] 4.1 Ejecutar `/atomic-design-toolkit:audit :vite :report` para inventariar componentes + gap de design system.
- [ ] 4.2 Ejecutar `/atomic-design-toolkit:storybook-audit :report :generate` para identificar y comenzar a cubrir componentes sin story, por pillar.
- [ ] 4.3 Generar jerarquía atomic de componentes con `/atomic-design-toolkit:generate <feature> :vite` según corresponda.

## 5. Validación funcional (interaction testing + e2e)

- [ ] 5.1 Añadir `@storybook/test` (play functions) a las stories clave y validar en el panel Interactions.
- [ ] 5.2 Integrar el test runner de Storybook (Playwright) en CI.
- [ ] 5.3 Integrar Playwright para e2e (locators resilientes; codegen; opcional: Playwright Test Agents planner/generator/healer).

## 6. Branding CORA en docs (capability `branding-cora`)

- [x] 6.1 Renombrar `docs.json` a `name: "CORA"` y alinear la description.
- [ ] 6.2 Incorporar el mark del colibrí (`apps/web/public/brand/hummingbird-black.png`) al site de docs vía `SidebarBanner` (con `imageUrl`) o `logo` en `docs.json` cuando el site quede conectado; anotar el wiring en el change.

## 7. Git workflow enforcement (capability `git-workflow-enforcement`)

- [x] 7.1 Crear `.githooks/guard-merged-branch.sh` (script central) y hooks `pre-commit`/`pre-push` que abortan en `main`/`dev` o en ramas ancestro de `origin/dev`.
- [x] 7.2 Crear hooks `post-merge`/`post-checkout` de recordatorio (no bloqueantes).
- [x] 7.3 Documentar la activación `git config core.hooksPath .githooks` en `AGENTS.md` y las reglas de branching (branch desde `dev` fresco, no trabajar en ramas mergeadas, borrar ramas tras merge).

## 8. Validación y definición de done

- [ ] 8.1 Ejecutar `pnpm tokens:build` + `pnpm tokens:check` (SSOT consistente).
- [ ] 8.2 `pnpm typecheck`, `pnpm lint`, `pnpm build` y tests existentes verdes.
- [ ] 8.3 Storybook build + smoke-serve local; e2e verdes.
- [ ] 8.4 Escribir evidencia y abrir/actualizar PR.
