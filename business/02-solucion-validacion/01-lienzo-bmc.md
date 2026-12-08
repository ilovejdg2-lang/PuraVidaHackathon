---
rendering: static
title: Lienzo BMC — Humanitarian Platform
description: Business Model Canvas (borrador) alineado al JTBD de desembolsos/donaciones Stellar.
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Lienzo BMC (borrador)

Borrador alineado al [JTBD de desembolsos](../01-problema-hipotesis/04-jtbd-desembolsos-stellar). Hay que validarlo con entrevistas y datos reales antes de tratarlo como verdad de mercado.

## Segmentos de clientes

- Operadores de albergue / ONG de respuesta
- Donantes (persona / empresa) que exigen trazabilidad
- Organizaciones autorizadas (gatekeepers de evidencia)
- Proveedores locales

## Propuesta de valor

Coordinar necesidad → aporte → evidencia → liberación con **trazabilidad on-chain** (Stellar) y firmas en cliente (Cavos), sin que secretos SDP vivan en el browser.

## Canales

- Humanitarian Web (`apps/web`)
- Redes de respuesta LATAM / partners de hackathon
- Holocron (Business Brain) para onboarding del equipo

## Relación con clientes

- Transparencia por necesidad concreta (no “cuenta general”)
- Estados visibles pendiente → entregada / liberada
- Escrow por hitos (Trustless Work / patrón equivalente) en fases posteriores

## Fuentes de ingreso (hipótesis)

- Fee de plataforma sobre **desembolsos**, parametrizable por campaña
  (`platform_fee_bps`); default global 0, objetivo 150 bps (detalle en
  `03-ejecucion-aceleracion/01-modelo-de-ingresos.md`)
- Servicios B2B a redes / gobiernos locales (post-hackathon)

## Recursos clave

- Contratos Soroban (`donation-manager`)
- Billetera embebida Cavos
- Stellar ledger + Horizon/RPC
- Nest + SDP (fase 2)

## Actividades clave

- Raise on-chain (fase 1)
- Desembolsos SDP con proxy Nest (fase 2)
- Evidencia y liberación por hitos

## Socios clave

- Stellar / PuraVida Hackathon
- Cavos
- Proveedores SDP / Financial Controller (fase 2)

## Estructura de costos

- Infra on-chain + RPC
- Hosting Presentation / Application
- Cumplimiento y operaciones de evidencia
