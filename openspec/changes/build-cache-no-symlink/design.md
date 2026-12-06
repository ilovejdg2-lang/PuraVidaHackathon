## Diseño

- En `worktree-symlink-pnpm-build.sh`, quitar `link_artifact "apps/web/.next"` y
  `link_artifact "apps/api/dist"`; conservar `link_artifact "node_modules"`.
- Los outputs son desechables; la velocidad se logra con caché real, no con reubicación.
