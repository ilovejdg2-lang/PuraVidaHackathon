---
rendering: static
title: Despliegue del proxy
description: "Cómo desplegar apps/proxy (capa 1) manteniendo el mismo origen que apps/web: reverse proxy /api/*, env y CI."
---

# Despliegue del proxy

`apps/proxy` es un paquete Next.js independiente (capa 1). A diferencia de `apps/api` (que vive en Render), el proxy es una app Next más, por lo que encaja naturalmente en **Vercel**. El requisito crítico es que **comparta origen con `apps/web`** (ver [run.md](./run) y la living spec `openspec/specs/architecture/spec.md`).

## Por qué el mismo origen

La sesión es una cookie **httpOnly + SameSite=Lax**, y el guard del proxy verifica el header `Origin`. Si la web y el proxy sirven desde orígenes distintos:

- La cookie no viajaría en la petición al proxy (not same-origin).
- El guard rechazaría la petición con `403 Origen no autorizado`.

Por lo tanto, el navegador debe ver **un solo origen**: web y proxy bajo el mismo dominio.

## Patrón recomendado: reverse proxy mismo-origen

El esquema más simple y correcto es poner un **reverse proxy** al frente que rutee por path, dejando un solo origen público:

```text
Navegador ──► https://app.example.com            (origen único)
                 │
                 ├── /api/*   ──► apps/proxy (Vercel / SSR)
                 └── /*       ──► apps/web   (Vercel)
```

- `apps/web` sirve la UI en `/` y todo lo no-`/api/*`.
- `apps/proxy` sirve únicamente `/api/escrow/{deploy,fund,submit}`.
- El reverse proxy (Vercel rewrites, Cloudflare, o un proxy de edge) enruta `api/api/*` al proxy pero **mantiene el origen público** (`https://app.example.com`), de modo que la cookie y el guard funcionan.

> Alternativa local equivalente: el mismo patrón se usa en desarrollo (un reverse proxy que sirva web y proxy bajo `http://localhost:3000`).

## Opciones de host

| Opción | Cómo | Notas |
| --- | --- | --- |
| **Vercel (proxy como segundo proyecto)** | Deploy de `apps/proxy` con `rootDirectory: apps/proxy`; en el proyecto de web o en el edge, rewrite `/api/*` → dominio del proxy (SSR, server-side, no redirect 301) | Recomendada: mantiene un solo origen público |
| **Vercel (mismo proyecto)** | Añadir el código del proxy dentro del deploy de la web (un solo `next build`) | Más simple de operar, pero mezcla capas; no es la topología objetivo |
| **Render (web service)** | Como `apps/api`, con un reverse proxy/load balancer delante que sirva web y proxy mismo-origen | Válido si se centraliza en Render |

> La topología objetivo del monorepo separa las capas en paquetes. Deployar el proxy como **proyecto Vercel separado** + rewrite mismo-origen es lo que respeta esa separación sin romper la sesión.

## Configuración por entorno

Variables para el proyecto del proxy:

| Variable | Entorno | Propósito |
| --- | --- | --- |
| `API_URL` | server (Vercel) | Base de `apps/api` (Render), p. ej. `https://<api>.onrender.com` |
| `TRUSTLESS_WORK_API_KEY` | server (Vercel) | API key de Trustless Work |
| `NEXT_PUBLIC_PROXY_URL` | public | Mismo valor que el origen público compartido (para que la web lo use) |

Para el proyecto de la web:

| Variable | Entorno | Propósito |
| --- | --- | --- |
| `NEXT_PUBLIC_PROXY_URL` | public | URL pública del proxy = mismo origen (`https://app.example.com`) |

> `NEXT_PUBLIC_PROXY_URL` en la web debe apuntar al **mismo origen público** (no a un subdominio distinto). Si el reverse proxy expone `/api/*`, la web puede usar el origen raíz y construir `/api/...`.

## CI / checks

El paquete tiene sus propios checks, ejecutables desde la raíz:

```bash
pnpm --filter @humanitarian-platform/proxy lint
pnpm --filter @humanitarian-platform/proxy typecheck
pnpm --filter @humanitarian-platform/proxy test
pnpm --filter @humanitarian-platform/proxy build
```

Esos mismos comandos deben correr en CI para la capa proxy, junto con los de `apps/web` y `apps/api` (se agregan al pipeline existente de Turborepo).

## Checklist de release

- [ ] `TRUSTLESS_WORK_API_KEY` configurada y **solo server-side** (nunca `NEXT_PUBLIC_*`).
- [ ] `API_URL` apunta a `apps/api` en Render y es alcanzable desde Vercel.
- [ ] Reverse proxy mismo-origen activo: `POST /api/escrow/deploy` responde `200` (no `403` ni `301` cross-origin).
- [ ] Sesión: cookie httpOnly llega al proxy (mismo origen).
- [ ] Vercel: `rootDirectory: apps/proxy` y build de monorepo igual que `apps/web`.
