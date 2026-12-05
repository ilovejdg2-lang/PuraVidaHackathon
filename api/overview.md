---
rendering: static
title: Resumen de la API
description: Nest local — identidad, campañas, materiales, custodia y transparencia (Testnet).
status: draft
---

# Resumen de la API

`apps/api` es el **middleware TypeScript** del monorepo: identidad, campañas, **materiales** (bienes off-chain), custodia/donativos económicos y transparencia. Autenticación de servicio y secretos de borde **no** van al navegador. El proxy SDP / desembolsos sigue siendo fase posterior; el módulo de materiales ya está en Nest.

| Entorno | URL base (desarrollo) |
| --- | --- |
| Nest local | `http://127.0.0.1:3001` |

Guías humanas (además del OpenAPI):

- [Campañas](./campaigns)
- [Materiales](./materials) — `PV-…` / `PK-…`, recepción, chat, geo sandbox
- [Transparencia](./transparency)
- [Identidad](./identity)
- [Custodia](./custody)

El contrato canónico generado para la pestaña OpenAPI es `openapi/openapi.json` (aún centrado en donativos USDC; las rutas de materiales están documentadas en [materials](./materials) hasta fusionar el stub).

Las páginas OpenAPI del sidebar se generan desde ese JSON: método, path, parámetros, cuerpos y respuestas, con el panel *Try it* de Holocron.