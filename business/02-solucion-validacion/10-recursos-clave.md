---
rendering: static
title: Recursos clave
description: Stack, partners, datos — expandido desde Propuesta Inicial (docx) y monorepo.
status: draft
skill: business-brain
phase: 2
focus: bmc
---

# Recursos clave

> Expandido. Pendiente de validación con entrevistas.

## Tecnológicos
- **Red Stellar (ledger + Horizon/RPC):** registro y verificación de movimientos on-chain. Clave para la propuesta de trazabilidad.
- **Contratos Soroban (`contracts/donation-manager`):** reglas del raise (donaciones, roles, desembolsos, eventos). Es la fuente de verdad on-chain.
- **Billetera Cavos embebida:** firma en el cliente (inicio de sesión sencillo). Reduce fricción de onboarding del donante.
- **Trustless Work (escrow por hitos):** custodia y liberación condicionada a hitos. Provee el mecanismo de "solo se paga si se entrega".
- **Nest + SDP (fase 2):** orquestación de desembolsos en servidor; los secretos nunca viven en el navegador.
- **Backend NestJS + Postgres (Neon) + Auth.js:** aplicación, datos y sesión.

## Intelectuales
- **Modelo de estados por necesidad y cadena de evidencia:** diferenciador del producto.
- **Diseño de seguridad (claves en servidor, firmas en cliente).**
- **Documentación (Business Brain / monorepo / OpenSpec)** como activo de iteración.

## Humanos
- **Equipo técnico multi-disciplinario** (web, API, contratos, producto).
- **Conocimiento del ecosistema Stellar/humanitario y de partners (Cavos, Trustless Work, SDP).**
- **Red de organizaciones/voluntariado** para pilotos.

## Financieros
- **Tiers gratuitos/baratos de infra (Vercel, Render, Neon)** durante el hackathon.
- **Presupuesto para operaciones de evidencia/cumplimiento** en fases posteriores.

## Partners / red
- Stellar / PuraVida Hackathon · Cavos · Trustless Work · SDP (fase 2) · AsoBlockchain Costa Rica · red LATAM.

## Brechas / dependencias
- **Estados por necesidad (6)** y **pago directo a proveedor aprobado** — en implementación (issues #29/#28).
- La integración SDP real está en fase 2.
