---
rendering: static
title: Resumen de la API
description: Borde HTTP Nest para health checks y orquestación SDP (fase 2).
status: draft
---

# Resumen de la API

`apps/api` es el **middleware TypeScript** del monorepo: autenticación de servicio, límites de tasa y proxy hacia SDP Stellar **sin** exponer secretos al navegador. La UI en `apps/web` habla con Horizon/Soroban directamente en fase 1; esta API crece en **fase 2 (desembolsos)**.

| Entorno | URL base (desarrollo) |
| --- | --- |
| Nest local | `http://localhost:3000` |

El contrato canónico para esta pestaña es `openapi/openapi.json`. Cuando Nest publique un spec generado desde decorators, ese archivo debe reemplazar o fusionarse con el stub del repo.

Las páginas siguientes del sidebar se **generan desde OpenAPI**: método, path, parámetros, cuerpos y respuestas, con el panel *Try it* de Holocron.