# Evidencia — No symlink `.next` / `dist` (B)

**Contrato:** `.agents/worktrees/no-next-symlink/subordinate-no-next-symlink.md`
**Worktree:** `.agents/worktrees/no-next-symlink` (rama `no-next-symlink`)
**Baseline:** `4e99319` (rebased sobre el trunk)
**Fecha:** 2026-12-05
**Implementer:** opencode (direct)

## Objetivo

Dejar de symlinkear outputs de build (`.next`, `dist`) al caché XDG de
`node_modules`. Conservar solo el compartido de `node_modules`.

## Cambios aplicados

Archivo editado: `.agents/scripts/worktree-symlink-pnpm-build.sh`

1. **Quitadas** las llamadas `link_artifact "apps/web/.next"` y
   `link_artifact "apps/api/dist"`.
2. **Conservada** `link_artifact "node_modules"`.
3. **Comentario actualizado**:
   - Header: se describe que solo se comparte `node_modules`; se documenta por
     qué los outputs de build ya no se symlinkean (outputs desechables y
     resolución ESM de módulos no hoisted, p.ej. `pg`, porque
     `apps/web/node_modules` no está espejado en el caché →
     `ERR_MODULE_NOT_FOUND`).
   - Bloque de llamadas: se indica "pnpm workspace root only".

Los únicos match de `.next` / `dist` restantes en el script son en comentarios
(líneas 5 y 61), no en llamadas a `link_artifact`.

## Verificación

| Check | Resultado |
| --- | --- |
| `bash -n .agents/scripts/worktree-symlink-pnpm-build.sh` | OK (sintaxis) |
| `make lint-shell` (check-no-devnull-redirects) | OK (`lint-shell OK`) |
| Test funcional en scratch dir | solo `node_modules` adquiere symlink; no se crean `.next`/`dist` |

### Test funcional (scratch)

```
$ bash .agents/scripts/worktree-symlink-pnpm-build.sh /tmp/opencode/wt-test-$$
linked node_modules -> cache
OK: pnpm build artifact symlinks → ~/.cache/humanitarian-platform/pnpm-build-3556218386

$ ls -la $SCRATCH | grep -E 'node_modules|\.next|dist|apps'
apps           -> (dir normal, sin symlink)
node_modules    -> ~/.cache/.../node_modules  (symlink)

$ find $SCRATCH -type l
$SCRATCH/node_modules
```

Confirmación: **ya no se crea symlink `.next` ni `dist`**; solo `node_modules`.

## Diff del script (resumen)

```diff
-# Symlink pnpm/npm build artifacts for a worktree (or current checkout).
+# Symlink pnpm dependencies for a worktree (or current checkout).
-# Shares heavy dirs across worktrees via XDG cache so each tree does not
-# reinstall: node_modules (root), docs-site/node_modules, apps/web/.next.
+# Shares the heavy `node_modules` dep across worktrees via XDG cache so each
+# tree does not reinstall. Build outputs (.next, dist) are intentionally NOT
+# symlinked: they are disposable, and relocating them out of the tree breaks
+# ESM resolution of non-hoisted modules (e.g. `pg`) because
+# `apps/web/node_modules` is not mirrored in the cache → ERR_MODULE_NOT_FOUND.

-# pnpm workspace root + Next/API build caches.
+# pnpm workspace root only. Build outputs (.next, dist) stay local — see
+# header comment (ESM resolution of non-hoisted modules).
 # NOT docs-site/node_modules: Holocron runs under Podman with
 # -v "$WT:/work" — a symlink into XDG cache is outside that mount and breaks SSR.
 link_artifact "node_modules"
-link_artifact "apps/web/.next"
-link_artifact "apps/api/dist"
```

## Alcance / fuera de alcance

- No se tocó nada de `apps/*` ni `packages/*`.
- El mecanismo de caché de `node_modules` queda intacto (mismo `link_artifact`,
  mismo `CACHE_ROOT`).
- Sin cambios en Makefile ni doc.

## Condiciones de parada

No se activaron (cambios dentro de alcance, verificación verde, compartido de
`node_modules` preservado).
