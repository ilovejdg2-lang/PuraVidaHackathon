---
rendering: static
title: Ejecutar el proxy (local)
description: Requisitos, variables de entorno y comandos para levantar apps/proxy en local. La exigencia de mismo origen entre web y proxy.
---

# Ejecutar el proxy (local)

Esta guía cubre `apps/proxy` (capa 1). A diferencia de `apps/web` y `apps/api`, el proxy **no** se levanta con el `dev` raíz por defecto: es un paquete propio que corre en su propio puerto `3010`.

## Qué es el proxy

Es la **capa 1**: un servidor Next solo con rutas API (`/api/escrow/{deploy,fund,submit}`) que hacen **forward** a Nest (`apps/api`). La UI (`apps/web`) llama al proxy vía `NEXT_PUBLIC_PROXY_URL`; el proxy, server-side, reenvía a Nest. No tiene lógica de negocio ni acceso directo a base de datos / Stellar / Trustless Work.

> El nombre correcto es **Proxy** (backend for frontend delgado), no BFF ni API Gateway: hay un solo cliente y un solo backend (ver living spec `openspec/specs/architecture/spec.md`).

## Requisitos

- **Node ≥ 24.9** (`engines` del root; ver `.nvmrc`).
- **pnpm 11.1.2** (`packageManager` del root).
- Dependencias instaladas del monorepo (`pnpm install --frozen-lockfile`).

## Variables de entorno

El proxy lee las siguientes variables (todas opcionales con fallbacks locales):

| Variable | Alcance | Default | Propósito |
| --- | --- | --- | --- |
| `API_URL` | server | `http://localhost:3001` | Base de Nest (server-side, manda sobre `NEXT_PUBLIC_API_URL`) |
| `NEXT_PUBLIC_API_URL` | public | `http://localhost:3001` | Fallback de la base de Nest |
| `TRUSTLESS_WORK_API_KEY` | server | *(vacío)* | API key de Trustless Work; **requerida** server-side para los flujos habilitados |
| `NEXT_PUBLIC_PROXY_URL` | public | `http://localhost:3010` | URL que el navegador usa para alcanzar el proxy |

Ejemplo mínimo (`.env.local` del workspace o env del proceso):

```env
API_URL=http://localhost:3001
NEXT_PUBLIC_API_URL=http://localhost:3001
TRUSTLESS_WORK_API_KEY=<tu-key>
NEXT_PUBLIC_PROXY_URL=http://localhost:3010
```

> `TRUSTLESS_WORK_API_KEY` es un secreto: **solo server-side**, nunca en cliente. El guard del proxy la valida (devuelve `503` si falta).

## Cómo correrlo

Desde la raíz del monorepo:

```bash
pnpm --filter @humanitarian-platform/proxy dev
```

El proxy escucha en `http://localhost:3010` por defecto (ver `apps/proxy/package.json`, script `dev`).

También puedes correr build + start de producción:

```bash
pnpm --filter @humanitarian-platform/proxy build
pnpm --filter @humanitarian-platform/proxy start
```

## Exigencia de mismo origen

**Importante**: el proxy y la web **deben compartir origen** para que la sesión funcione.

El guard del proxy verifica que el header `Origin` de cada petición coincida con el origen del propio proxy (`new URL(request.url).origin`). Además, la cookie de sesión es **httpOnly + SameSite=Lax**; si el navegador hablara con el proxy desde otro origen, la cookie no viajaría ni el X pasaría.

En **local**, esto significa que la web no debe llamar al proxy de forma cross-origin: el tráfico debe pasar por un **reverse proxy** que sirva web y proxy bajo el mismo origen (por ejemplo, `/api/*` → `apps/proxy`, y el resto → `apps/web`). Consulta la [guía de despliegue](./deploy) para el patrón en producción.

## Verificación

Con el proxy levantado, una llamada a un endpoint sin origen válido devuelve `403`:

```text
POST /api/escrow/deploy
Origin: http://localhost:3000   # distinto del origen del proxy
→ 403 { "error": "Origen no autorizado." }
```
