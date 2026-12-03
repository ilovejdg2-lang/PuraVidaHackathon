# ADR 0001 — Capas Clean Architecture y Cavos mínimo (fase 1)

- **Status:** Accepted
- **Date:** 2026-03-26
- **Context:** OpenSpec `2026-03-26-raise-on-chain-cavos-minimal`

## Context

El monorepo mezcla Presentation (Next), Application (Nest), tipos compartidos, clientes Stellar y contratos Soroban. El equipo necesita nombres de producto (HumanitarianWeb / HumanitarianApi) en diagramas y una decisión clara: el raise on-chain **no** depende de Nest ni de la API key del Financial Controller del SDP.

## Decision

1. **Capas** (paths estables; ids de diagrama = rol Clean Architecture):
   - Presentation → `apps/web` (HumanitarianWeb)
   - Application → `apps/api` (HumanitarianApi)
   - Domain liviano → `packages/shared`
   - Infrastructure TS → `packages/stellar` (+ futuro `packages/sdp-client`)
   - Infrastructure on-chain → `contracts/*` (Rust / Soroban)
2. **Fase 1 (este change):** raise on-chain + Cavos embebido en el cliente. Firmas y G-address viven en Presentation + `packages/stellar`. Nest es opcional.
3. **Fase 2 (issues posteriores):** Nest como borde — auth de servicio, rate-limit, proxy SDP. La API key del Financial Controller **nunca** llega al browser.
4. **UI:** tema MUI en escala de grises hasta definir tokens de marca. Sin overrides ad hoc sobre el sistema de diseño.

## Consequences

- La implementación de raise + Cavos puede avanzar sin bloquearse en SDP.
- Issues de equipo cubren sdp-client, proxy Nest, desembolsos y extensiones Cavos.
- El contrato `donation-manager` deja de ser plantilla `hello` al cerrar este change (o en un follow-up explícito en tasks).