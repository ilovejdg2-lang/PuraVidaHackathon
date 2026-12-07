## 1. Script

- [x] 1.1 Quitar symlink de `apps/web/.next` y `apps/api/dist`.
- [x] 1.2 Conservar `node_modules` compartido y actualizar comentarios.
- [x] 1.3 Clave de caché por lockfile + plataforma (`cksum` del lockfile + `uname -m`-libc), no por ruta.
- [x] 1.4 Modo `verify` que comprueba bindings nativos de la plataforma vigente.

## 2. Verificación

- [x] 2.1 Sintaxis/lint del script.
- [x] 2.2 Build de web con `.next` local OK (post-fix de `pg`).
- [x] 2.3 `verify` detecta bindings en caché poblada por Podman (musl) y por host (glibc).
- [x] 2.4 `make install` corre `verify` después de `pnpm install` y pasa end-to-end.
- [x] 2.5 `build-storybook` local OK (sin `Cannot find native binding`).
