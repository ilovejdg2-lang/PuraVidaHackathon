# ADR 0001 — Capas Clean Architecture y Cavos mínimo (fase 1)

- **Status:** Accepted
- **Date:** 2026-03-26
- **Context:** OpenSpec `2026-03-26-raise-on-chain-cavos-minimal`

## Context

El monorepo mezcla Presentation (Next), Application (Nest), shared types, clientes Stellar y contratos Soroban. El equipo necesita nombres de producto (HumanitarianWeb / HumanitarianApi), no ids de stack en diagramas, y una decisión clara: el raise on-chain **no** depende de Nest ni de la API key del Financial Controller del SDP.

## Decision

1. **Capas** (paths estables; ids de diagrama = rol Clean Architecture):
   - Presentation → `apps/web` (HumanitarianWeb)
   - Application → `apps/api` (HumanitarianApi)
   - Domain liviano → `packages/shared`
   - Infrastructure TS → `packages/stellar` (+ futuro `packages/sdp-client`)
   - Infrastructure on-chain → `contracts/*` (Rust / Soroban)
2. **Fase 1 (este change):** raise on-chain + Cavos embebido en el cliente. Firmas y G-address viven en Presentation + `packages/stellar`. Nest es opcional.
3. **Fase 2 (issues):** Nest como borde — auth de servicio, rate-limit, proxy SDP. La API key del Financial Controller **nunca** llega al browser.
4. **UI:** tema MUI en escala de grises hasta definir brand tokens. Sin overrides de host sobre design tokens futuros.

## Consequences

- `/opsx-apply` implementa raise + Cavos sin bloquearse en SDP.
- Issues de equipo cubren sdp-client, Nest proxy, Desembolsos y Cavos+.
- Contratos `donation-manager` dejan de ser plantilla `hello` en el apply de este change (o follow-up explícito en tasks).
