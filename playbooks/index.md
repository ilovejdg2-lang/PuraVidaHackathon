---
title: Playbooks — home (placement)
description: Dónde viven los playbooks según /document-this. No es un playbook autorado.
status: draft
---

# Playbooks — home

Esta página es un **mapa de ubicación** para dogfood Holocron. No sustituye `/playbook-authoring`.

## Routing (`/document-this`)

| Pregunta | Tipo | Home |
| --- | --- | --- |
| ¿Requiere contexto de ingeniería? **Sí**. ¿Elegir camino bajo incertidumbre? **Sí** | **Playbook** | Este repo: `playbooks/` |
| Secuencia concreta con comandos | **Runbook** | Este repo: `runbooks/` (junto al sistema) |
| Proceso de negocio recurrente sin código | **SOP** | Business Brain / handbook: `business/_procedimientos/` |

## Diátaxis

- **Playbooks** → cuadrante **How-to** (con sabor Explanation en el árbol de decisión).
- **OpenAPI** → cuadrante **Reference** (pestaña Holocron `openapi`).
- **BMC / JTBD / capas** → Business Brain (Explanation + Reference de negocio), no playbooks.

## Siguiente paso

Invocar `/playbook-authoring` para el primer playbook real (p. ej. raise on-chain vs desembolso SDP). No redactar el playbook desde `/document-this`.
