---
rendering: static
title: Solución ideal
description: Funcionalidades core del raise y la evidencia — pre-llenado desde Propuesta Inicial (docx).
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Solución ideal

> Pre-llenado desde `business/Propuesta Inicial.docx`. Pendiente de validación (entrevista de solución / MVP).

## Centro digital de coordinación de ayuda
- Ante una emergencia **validada** por una institución/entidad autorizada, se habilita una **página del evento**.
- **Comunidades** reportan daños y necesidades.
- **Organizaciones verificadas** administran albergues, registran inventarios y publican solicitudes.
- **Donantes** consultan un mapa y deciden dónde aportar.
- Estado por necesidad: pendiente → parcialmente cubierta → cubierta → en compra → en tránsito → entregada.

## Característica distintiva: aporte vinculado y cumplimiento verificable
- Cada **aporte económico se vincula a una necesidad específica** (p.ej. financiar 200 filtros de agua para un albergue), no a una cuenta general.
- El **pago se hace al proveedor aprobado**, no a una persona desconocida.
- La entrega se documenta con **evidencia + aprobación** de una organización responsable.
- **Trazabilidad on-chain** (Stellar) de los movimientos y **escrow por hitos** (Trustless Work) que libera fondos cuando se confirma la entrega.

## Stack habilitador
- Web/mapa Humanitaria (`apps/web`).
- Billetera integrada Cavos (inicio de sesión sencillo, firmas en cliente).
- Stellar (registro de movimientos) + Trustless Work (fondos en escrow por hitos).
