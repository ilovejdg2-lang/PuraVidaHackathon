## Context

`apps/web` es una app Next.js 16 App Router con MUI y tema `brandedTheme.ts` (CORA). Los tokens de diseño viven en `tokens/tokens.json` (paleta `color.brand.*`), consumidos vía `pnpm tokens:build`. No hay Storybook ni inventario de componentes. El `atomic-design-toolkit` (v1.3.10) aporta comandos para auditoría, generación atomic y setup de Storybook (Vite/React).

## Goals / Non-Goals

**Goals**:
- Dejar documentada la marca CORA como base establecida del design system.
- Levantar Storybook con taxonomía atomic pillar-first, tokens CORA como SSOT, y enforcement de título de stories.
- Establecer interaction testing (play functions) y e2e con Playwright para validar la marca y el comportamiento.

**Non-Goals**:
- Modificar el runtime de la app (no se cambia la UI).
- No re-diseñar la marca: se consume lo que Angie ya definió.
- No implementar todos los componentes de una vez: el setup y el inventario primero; la cobertura es incremental por pillar.
- El hook de git workflow no reemplaza las code reviews ni el CI: es un guard temprano local.

## Decisions

- **Storybook con Vite** para `apps/web` (bundle existente Vite/React). Usar `storybook-setup` del toolkit para bootstrap con taxonomía pillar-first.
- **Taxonomía atomic**: `src/components/{atoms,molecules,organisms,templates}/`; el DS compartido bajo `src/components/ui/` con títulos `Platform/<AtomicLevel>/<Component>`. Título de story: `<Pillar>/<AtomicLevel>/<Component>` (enforcement).
- **Tokens como SSOT**: las Foundations stories (`Platform/Foundations/Colors|Typography|Spacing|Radius`) renderizan los valores reales de `tokens.json` vía el tema — sin hex hardcodeados. Reusar `brandedTheme.ts`.
- **Interaction testing** con `@storybook/test` (play functions) + test runner (Playwright) en CI; e2e con Playwright (codegen para locators resilientes; MCP/CLI para sesiones). Los **Playwright Test Agents** (planner/generator/healer) se pueden usar para generar y mantener specs e2e.
- **Enforcement**: hook/CI que bloquea stories con `title:` que no matchea el path (taxonomía). Preparar la config; el hook es decisión del equipo.
- **Branding CORA en docs**: `docs.json` pasa a `name: "CORA"` con description alineada. El mark del colibrí se incorpora vía `SidebarBanner` (con `imageUrl`) al quedar conectado el site, o con `logo` en `docs.json` una vez el asset esté en el `public/` del site de docs.
- **Git workflow enforcement**: hooks en `.githooks/` (sin husky; es la vía más simple sobre el repo) invocando `.githooks/guard-merged-branch.sh`. Se activan con `git config core.hooksPath .githooks` (documentado en `AGENTS.md`). `pre-commit`/`pre-push` abortan en `main`/`dev`, en ramas ancestro de `origin/dev`, o cuando se opera desde el working tree principal (todo el trabajo de features debe hacerse en worktrees dedicados `.agents/worktrees/<slug>`); `post-merge`/`post-checkout` solo recuerdan limpieza (no bloquean).

## Risks / Trade-offs

- **Permalinks**: retitular stories existentes rompe URLs; documentar cualquier retitle.
- **Cobertura**: curar componentes *showcase-worthy* antes de author stories; no carpet-bomb.
- **Dependencia del toolkit**: los comandos asumen Vite/React; validar contra el setup de `apps/web`.
- **Tokens divergentes**: el `tokens-consolidate` debe señalar divergencias, nunca mergear en silencio.
- **Tiempo**: el bootstrap + primeros pillars es incremental; la cobertura total es larga.
