## Why

El script `worktree-symlink-pnpm-build.sh` relocalizaba outputs de build
(`apps/web/.next`, `apps/api/dist`) al caché XDG. Como los artefactos compilados
resuelven módulos por ancestros, desde el caché no se encontraba
`apps/web/node_modules` y fallaba la resolución ESM de módulos no hoisted
(`ERR_MODULE_NOT_FOUND`, p.ej. `pg`).

Además, la caché compartida tenía dos defectos de diseño que causaban
`Cannot find native binding` recurrente:

1. **Clave de caché por ruta, no por contenido/plataforma.** El hash se derivaba
   de `$ROOT_REPO` (ruta del repo), no del lockfile ni de la plataforma. Distintos
   worktrees/lockfiles mapeaban a la misma caché (o a cachés huérfanas), y una
   caché poblada para una plataforma quedaba stale para otra.
2. **Divergencia de toolchain (libc) entre local y CI.** Local instala vía
   Podman `node:24-alpine` (**musl**); CI corre `ubuntu-latest` (**glibc**). Los
   bindings nativos (`@oxc-parser`, `@rolldown`) se compilan contra la ABI del
   libc, así que la caché musl era incompatible con el consumidor glibc.

## What Changes

- El script comparte solo `node_modules`; `.next` y `dist` quedan locales.
- La clave de caché ahora depende de **lockfile + plataforma** (`cksum` del
  `pnpm-lock.yaml` + `uname -m`-libc), no de la ruta.
- Se añade un modo `verify` que comprueba que la caché contenga los bindings
  nativos de la plataforma vigente antes de declararla válida; si faltan,
  falla con instrucción de reconciliar (`pnpm install --frozen-lockfile`).
- `make install` corre `verify` después de `pnpm install`.
- Se documenta la convención de consistencia de toolchain local↔CI (ver mejor-toolkits).

## Capabilities

### New Capabilities

- `build-cache-no-symlink`: outputs de build locales; `node_modules` compartido.
- `build-cache-verify-bindings`: verificación de bindings nativos por plataforma
  antes de aceptar la caché.

## Impact

Fix de build y de recurrencia de `Cannot find native binding`; sin cambio de
comportamiento de aplicación.
