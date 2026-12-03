---
title: OpenAPI — dónde vive
description: Cómo enlaza la especificación HTTP con la pestaña API Reference de Holocron.
status: draft
---

# OpenAPI — dónde vive

Holocron muestra la pestaña **API Reference** a partir de un archivo OpenAPI en el repo. Esta página solo orienta; el detalle de cada endpoint lo genera Holocron desde el JSON.

| Qué | Dónde |
| --- | --- |
| Spec canónica (cuando exista) | `apps/api` o `openapi/openapi.yaml` generado desde Nest |
| Lo que lee Holocron | `openapi/openapi.json`, declarado en `docs.json` → `"openapi": "openapi/openapi.json"` |
| Tipo de documento | **Referencia** (consulta rápida), no tutorial paso a paso |

Cuando la API Nest esté lista, el flujo del equipo será generar o publicar el JSON y verificar que la pestaña **API** en local (`make docs-bootstrap`) muestra los paths esperados.