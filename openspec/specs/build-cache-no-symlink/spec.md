# build-cache-no-symlink Specification

## Purpose

El caché de build comparte únicamente `node_modules`; los outputs de build (`apps/web/.next`, `apps/api/dist`) se generan localmente para evitar fallos de resolución ESM por reubicación fuera del árbol.

## Requirements

### Requirement: Solo node_modules compartido

El script `worktree-symlink-pnpm-build.sh` MUST symlinkear únicamente `node_modules`.

#### Scenario: Revisión del script

- **WHEN** se inspecciona el script
- **THEN** SHALL no invocar `link_artifact` para `.next` ni `dist`

### Requirement: Outputs de build locales

`apps/web/.next` y `apps/api/dist` MUST generarse localmente en el árbol.

#### Scenario: Después de un build

- **WHEN** se ejecuta un build
- **THEN** `.next`/`dist` SHALL ser directorios locales, no symlinks

### Requirement: Builds funcionales

Los builds de web y API MUST funcionar con `.next`/`dist` locales.

#### Scenario: Build de web

- **WHEN** se ejecuta `next build`
- **THEN** SHALL completar sin `ERR_MODULE_NOT_FOUND`
