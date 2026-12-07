## Diseño

- En `worktree-symlink-pnpm-build.sh`, quitar `link_artifact "apps/web/.next"` y
  `link_artifact "apps/api/dist"`; conservar `link_artifact "node_modules"`.
- Los outputs son desechables; la velocidad se logra con caché real, no con reubicación.

### Clave de caché por lockfile + plataforma

- En lugar de `REPO_HASH="$(cksum <<< "$ROOT_REPO")"` (ruta), calcular:
  `LOCKFILE_HASH="$(cksum < pnpm-lock.yaml)"` y `PLATFORM_TAG="$(uname -m)-<libc>"`
  (glibc vs musl, detectado vía `ldd --version`).
- `CACHE_KEY="${LOCKFILE_HASH}-${PLATFORM_TAG}"` → `pnpm-build-$CACHE_KEY`.
- Un symlink existente que apunte a otra clave se re-apunta (`repointed`).

### Modo verify (bindings de plataforma)

- `cache_has_bindings($dir)` exige que exista `@oxc-parser/binding-linux-x64-*`
  y `@rolldown/binding-linux-x64-*` (acepta gnu o musl según con cuál se pobló).
- `verify` usa `ls .pnpm/ | grep` (no `compgen -G`, que falla con esos patrones).
- `Makefile install` corre `symlink-build` → `pnpm install` → `verify`. Si el
  verify falla, el install falla con instrucción de reconciliar.
