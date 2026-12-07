---
rendering: static
title: Movimiento de lógica DB/escrow: web → API NestJS
description: Hallazgo 2026-12-05 — mover lógica de backend desde el frontend al API.
---

# Movimiento de lógica de DB/escrow: web → API NestJS

- **Problema:** el frontend Next.js ejecutaba lógica de backend en rutas API propias
  (`apps/web/app/api/escrow/*` → `campaign-donation.ts`) con `pg`, SQL a `resq.*`,
  Supabase auth, Stellar y Trustless Work. Duplicaba dominio que ya vivía en `apps/api`.
- **Cambio:** se movió todo al API (módulo `Escrow` + `DonationsService`) y las rutas
  de web quedaron como *proxy delgado* hacia la API. Se eliminaron de web `pg` y
  `@humanitarian-platform/stellar`.
- **Helpers compartidos:** `fundPayload`, `deployPayload`, `USDC_ISSUER`, `address`,
  `amount` → `packages/shared/src/trustless-work.ts`.
