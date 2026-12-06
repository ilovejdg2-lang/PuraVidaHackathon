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

Borrador alineado al [JTBD de desembolsos](../01-problema-hipotesis/04-jtbd-desembolsos-stellar). Hay que validarlo con entrevistas y datos reales antes de tratarlo como verdad de mercado. Cada caja profundiza en su módulo (ver [índice](./00-modelo-de-negocio)).

## Segmentos de clientes

- Operadores de albergue / ONG de respuesta
- Donantes (persona / empresa) que exigen trazabilidad
- Organizaciones autorizadas (gatekeepers de evidencia)
- Proveedores locales (kind=supplier, verificados)

## Propuesta de valor

Coordinar necesidad → aporte → evidencia → liberación con **trazabilidad on-chain** (Stellar) y firmas en cliente (Cavos), sin que secretos SDP vivan en el browser. Estados visibles por necesidad concreta (no "cuenta general").

## Canales

- Humanitarian Web (`apps/web`)
- Redes de respuesta LATAM / partners de hackathon
- Holocron (Business Brain) para onboarding del equipo

## Relación con clientes

- Transparencia por necesidad concreta (no "cuenta general")
- Estados visibles pendiente → entregada / liberada, con el modelo de estados enriquecido
- Escrow por hitos (Trustless Work) con pago a proveedor aprobado (opción 1, issue #28)

## Fuentes de ingreso (hipótesis)

- Fees de plataforma sobre raises / desembolsos (validar disposición a pagar desde el MVP)
- Servicios B2B a redes / gobiernos locales (post-hackathon)

## Recursos clave

- Contratos Soroban (`donation-manager`) — **nota:** hoy el contrato es plantilla (`hello`); el contrato real es un gap pendiente (issue #2)
- Billetera embebida Cavos
- Stellar ledger + Horizon/RPC
- Nest + SDP (fase 2)

## Actividades clave

- Raise on-chain (fase 1, requiere contrato real)
- Desembolsos SDP con proxy Nest (fase 2)
- Evidencia y liberación por hitos, con pago a proveedor aprobado (gate de aprobación)

## Socios clave

- Stellar / PuraVida Hackathon
- Cavos
- Trustless Work (escrow)
- Proveedores SDP / Financial Controller (fase 2)

## Estructura de costos

- Infra on-chain + RPC (fees en stroops/XLM; reservas 1 XLM/cuenta)
- Hosting (Vercel/Render/Neon)
- Cumplimiento y operaciones de evidencia
- Detalle + modelo financiero preliminar en [13 — Estructura de costos](./13-estructura-de-costos)

## Métricas / OKR

- North Star: aportes liberados con evidencia verificada on-chain (ver [14 — Métricas](./14-metricas-de-impacto))
- OKR por fase: [08 — OKR](./08-okr)

## Estado de validación

| Módulo | Estado |
| --- | --- |
| Problema / solución | Ronda 1 validada |
| Segmentos / UVP / ventaja | Ronda 2 validada |
| Canales / ingresos / relaciones | Ronda 3 validada |
| Recursos / actividades / costos | Ronda 4 validada |
| Métricas / OKR | Ronda 5 escrita |
