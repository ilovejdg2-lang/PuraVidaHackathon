## Why

El script `worktree-symlink-pnpm-build.sh` relocalizaba outputs de build
(`apps/web/.next`, `apps/api/dist`) al caché XDG. Como los artefactos compilados
resuelven módulos por ancestros, desde el caché no se encontraba
`apps/web/node_modules` y fallaba la resolución ESM de módulos no hoisted
(`ERR_MODULE_NOT_FOUND`, p.ej. `pg`).

## What Changes

- El script comparte solo `node_modules`; `.next` y `dist` quedan locales.
- Se actualiza comentario/justificación en el script.

## Capabilities

### New Capabilities

- `build-cache-no-symlink`: outputs de build locales; `node_modules` compartido.

## Impact

Fix de build; sin cambio de comportamiento de aplicación.
