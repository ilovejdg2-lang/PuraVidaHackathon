---
rendering: static
title: Ventaja injusta
description: Entregable del espacio 02 — Solución y validación — ventaja injusta (hipótesis a validar).
---

# Ventaja injusta

> Estado: hipótesis de equipo (a validar con datos/entrevistas en v2). No se
> afirma un moat maduro.

## La ventaja que postulamos

1. **Evidencia del desembolso como diferenciador**: la mayoría de plataformas de
   crowdfunding prueban la *recaudación*; CORA demuestra el *desembolso*
   (fondo → evidencia → aprobación → liberación on-chain con hash). Es la pieza
   que genera confianza y compliance.
2. **Integración de 4 capas en un monorepo** (cliente / proxy / backend / on-chain)
   con puertos y adapters: permite aislar y auditar el flujo de custodia, y migrar
   de rail (hoy Trustless Work; mañana SDP o contrato propio) sin reescribir el
   dominio.
3. **Acceso temprano a rails Stellar**: escrow en testnet, billetera Cavos y el
   flujo de firmas embebido — stack poco común en el sector humanitario.
4. **Equipo multidisciplinario a la vez en producto e ingeniería** (negocio +
   contratos + API + frontend).

## Anclaje a Moats sostenibles (Cummings, "8 Moats")

| Moat | Cómo aplica a CORA | Estado |
| --- | --- | --- |
| **Workflow** | Coordinar necesidad→entrega verificada es misión-crítico para ONGs; cuánto más embebido quede en la operación diaria, más difícil de reemplazar. | Por construir (depende de adopción). |
| **Regulatory** | La trazabilidad on-chain auditable (evidencia con hash + aprobación multi-firmante + transparencia pública) genera confianza y apoyo a compliance — diferenciador en el sector humanitario. | Parcial (el flujo de evidencia ya existe). |
| **Data** | Datos propietarios de operaciones humanitarias reales (necesidades, entregas, proveedores verificados). | Por acumular. |
| **Network** | Efectos de red multi-lado: donantes ↔ ONGs ↔ proveedores; entre más actores, más valor. | Semilla (diseño multi-sided). |

> No se anclan (fuera de fase hackathón): Distribution, Ecosystem, Physical Infrastructure,
> Scale. El objetivo en v2 es avanzar a 2–3 de estos moats con adopción y datos reales.

## Lo que NO es aún una ventaja sostenible

- Sin entrevistas ni validación de mercado (v2).
- Mainnet en producción todavía no probado.
- La "ventaja" hay que probarla con adopción real y datos.

## Fuentes
BMC ([01-lienzo-bmc](./01-lienzo-bmc)), propuesta de valor
([05-propuesta-unica-de-valor](./05-propuesta-unica-de-valor)) y living spec de
arquitectura.
