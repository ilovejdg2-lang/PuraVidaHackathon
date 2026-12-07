---
rendering: static
title: Build cache: dejar de symlinkear .next / dist
description: Hallazgo 2026-12-05 — causa raíz ERR_MODULE_NOT_FOUND y fix del symlink de builds.
---

# Build cache: dejar de symlinkear `.next` / `dist`

- **Causa raíz:** `worktree-symlink-pnpm-build.sh` relocalizaba `apps/web/.next`
  (y `apps/api/dist`) al caché XDG. Los artefactos compilados resuelven módulos por
  ancestros; desde el caché no hay `apps/web/node_modules`, por lo que los módulos no
  hoisted (p.ej. `pg`) daban `ERR_MODULE_NOT_FOUND` en el build.
- **Fix:** el script ahora solo comparte `node_modules`; `.next` y `dist` quedan
  locales. Build outputs son desechables; la velocidad se logra con caché real, no con
  reubicación.
