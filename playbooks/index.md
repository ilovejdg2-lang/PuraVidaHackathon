---
rendering: static
title: Playbooks — inicio
description: Dónde viven los playbooks en el repo y cómo se distinguen de runbooks y SOPs.
status: draft
---

# Playbooks

Esta página no es un playbook en sí: es el **mapa** de dónde guardamos cada tipo de procedimiento y qué esperar de cada uno.

## ¿Qué va en cada carpeta?

| Pregunta | Tipo de doc | Dónde |
| --- | --- | --- |
| ¿Hay incertidumbre de ingeniería y hay que **elegir camino** antes de actuar? | **Playbook** | `playbooks/` (este árbol) |
| ¿Ya sabemos el camino y solo falta la **secuencia de comandos**? | **Runbook** | `runbooks/` (junto al sistema que operas) |
| ¿Proceso de negocio recurrente **sin** tocar código? | **SOP** | `business/_procedimientos/` o el handbook del equipo |

Los playbooks en Holocron aparecen en la pestaña **How-to**: ayudan a decidir; los runbooks ejecutan.

## Qué no es un playbook

- **OpenAPI** → pestaña **API Reference** (`openapi/openapi.json`).
- **BMC, JTBD, capas del monorepo** → **Modelo de Negocio** en `business/`.
- **Arquitectura, tokens, infra** → **Desarrollo** en `engineering/` y `tokens/`.

## Siguiente paso para el equipo

Cuando haga falta el primer playbook real (por ejemplo: raise on-chain vs desembolso vía SDP), redactadlo en `playbooks/` con la plantilla que use el repo y enlazadlo desde aquí. Esta página solo orienta; el contenido operativo va en archivos hijos.