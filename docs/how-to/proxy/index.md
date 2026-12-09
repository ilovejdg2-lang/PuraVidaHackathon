---
rendering: static
title: Capa Proxy (apps/proxy)
description: "Hub How-to — la capa 1 del monorepo: route handlers server-side que forwardean a Nest. Sin negocio."
---

# Capa Proxy (apps/proxy)

El **proxy** es la capa 1 de la arquitectura objetivo (ver [living spec `openspec/specs/architecture/spec.md`](../../../openspec/specs/architecture/spec.md)). Vive en su propio paquete `apps/proxy` y actúa como **gateway delgado** entre la UI (`apps/web`) y el backend Nest (`apps/api`).

## Qué hace

- Expone route handlers **server-side** `/api/escrow/{deploy,fund,submit}`.
- Maneja **session/auth** y el **guard de origen** (CSRF vía verificación de `Origin`).
- Hace **forward** a Nest para las operaciones de escrow / donación.
- **Sin lógica de negocio**: no toca base de datos, Stellar ni Trustless Work.

## Guías

1. [Ejecutar el proxy (local)](./run) — requisitos, variables de entorno, cómo levantarlo y la exigencia de mismo origen.
2. [Despliegue del proxy](./deploy) — reverse proxy mismo-origen en Vercel/Render, CI e implicaciones de la cookie de sesión.

## OpenSpec

- Living spec de arquitectura (SSOT): `openspec/specs/architecture/spec.md`
- Change del split del gateway: `openspec/changes/architecture-clean-split-gateway/` (proposal + design)
- Referencia histórica: ADR `0001-clean-architecture-layers-cavos-minimal` (mapeo Presentation/Application previo)
