---
rendering: static
title: Evidencia — divergencia de toolchain local vs CI (libc) rompe bindings nativos
description: Hallazgo — falta de best-practice: el toolchain debe ser consistente entre local y CI.
---

# Evidencia — herramientencia de toolchain local vs CI (libc) rompe bindings nativos

- **Fecha:** 2026-12-07.
- **Entorno:** local Podman rootless (`node:24-alpine`) vs GitHub Actions (`ubuntu-latest`).
- **Área:** build de Node/Storybook, caché pnpm symlink, bindings nativos.

## Anomalía

`build-storybook` local fallaba con `Cannot find native binding` (`@oxc-parser` /
`@rolldown`), y la caché pnpm symlink quedaba "desactualizada" a cada rato,
exigiendo `pnpm install --frozen-lockfile` manual para reconciliarla.

## Causa raíz (best-practice ausente)

El **toolchain efectivo divergía entre local y CI**:

| Contexto | Toolchain | libc | Bindings instalados |
| --- | --- | --- | --- |
| Local (`make install`) | Podman `node:24-alpine` | **musl** | `-musl` |
| CI (GitHub Actions) | `ubuntu-latest` + `setup-node` | **glibc** | `-gnu` |

Los bindings nativos se compilan contra la ABI del libc. La caché poblada por
Alpine (musl) era incompatible con el consumidor glibc (host/CI). El error no era
"falta un archivo": era **incompatibilidad de ABI** (`-musl` vs glibc).

No existe convención en better-toolkits que exija consistencia de toolchain
local↔CI → "standardization gap" (raíz de la recurrencia).

## Evidencia

```bash
# local: instala con Alpine (musl)
grep -E "NODE_BASE|NODE_IMAGE" Makefile   # docker.io/library/node:24-alpine
# caché local poblada por Podman → bindings musl
ls <cache>/node_modules/.pnpm/ | grep -E "oxc-parser\+binding|rolldown\+binding"
# → @oxc-parser+binding-linux-x64-musl@0.155.0

# CI: usa ubuntu-latest (glibc)
grep -E "runs-on" .github/workflows/ci.yml   # ubuntu-latest en todos los jobs
```

El host local corre GLIBC 2.43; el binding `-musl` es ABI-incompatible.

## Conclusión / decisión

- La convención debe ser: **el toolchain (libc/plataforma) DEBE ser consistente
  entre local y CI**. Si se usa Alpine (musl), ambos corren en Alpine; si glibc,
  ambos en glibc. Nunca mezclar.
- Definir el toolchain canónico una vez y referenciarlo desde `Makefile` local y
  desde `ci.yml` (vía `container:`).
- En PuraVida: alinear local a CI (glibc) o CI a local (Alpine); se eligió
  documentar la convención y aplicar la consistencia.
- Recurrencia: guard que valide que los bindings instalados coinciden con la ABI
  de la imagen (p.ej. `ldd --version` / `apk` vs `apt`).
