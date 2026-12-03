# Design

## Context

Ver `proposal.md` (motivación JTBD donante/operador). El monorepo ya define capas en ADR `docs/adr/0001-clean-architecture-layers-cavos-minimal.md`. El contrato `contracts/donation-manager` sigue en plantilla mínima; `packages/stellar` centraliza SDK off-chain. Nest (`apps/api`) existe pero no es gate de fase 1.

Restricciones: Podman rootless para dogfood, passphrase local documentada en `how-to/stellar/local-network.md`, tokens MUI en escala de grises.

## Goals / Non-Goals

**Goals:**

- Flujo UI → Cavos (firma) → `packages/stellar` → Soroban `donation-manager` en red local Quickstart.
- Tipos compartidos mínimos en `packages/shared` para montos/ids de raise.
- Pruebas automatizables alineadas con escenarios OpenSpec (smoke + unit donde aplique).

**Non-Goals:**

- Proxy SDP, desembolsos fiat, Financial Controller API keys (fase 2 / issues de equipo).
- SEP-1 `stellar.toml` producción, mainnet, o integración Nest obligatoria.
- Sustituir Holocron ni Business Brain — solo enlaces.

## Decisions

1. **Orquestación off-chain en `packages/stellar`:** Presentation importa funciones de alto nivel (build/sign/submit) en lugar de SDK disperso en componentes React — facilita tests sin UI.
2. **Cavos en `apps/web`:** wrapper delgado; estado de sesión y G-address en capa Presentation; no persistir seeds en `localStorage` sin decisión explícita de producto (default: sesión Cavos).
3. **Contrato Soroban:** evolucionar `donation-manager` desde plantilla `hello` a método de registro de aporte acorde al spec; deploy vía Makefile/Podman existente.
4. **Errores:** mapear fallos RPC/Horizon a mensajes de usuario en español; log técnico en servidor dev solo si corre en contenedor (sin secretos).
5. **better-toolkits #195:** dependencia upstream para parity OPSX completo — **no** bloquear este change; skills ya extraídos en `.agents/skills/openspec-*`.

Alternativas rechazadas:

- **Nest como firma server-side:** viola non-goal fase 1 y expone superficie de secretos.
- **SDK Stellar directo en cada página:** duplica lógica y rompe testabilidad.

## Risks / Trade-offs

- [Contrato aún plantilla] → Mitigation: tarea explícita en `tasks.md` antes de demo on-chain.
- [Cavos API drift hackathon] → Mitigation: acotar a “minimal embedded” y documentar versión en `apps/web/package.json`.
- [Sin Application API] → Mitigation: rate-limit y anti-abuse quedan fuera de MVP; documentar en proposal Impact.

## Migration Plan

1. Completar artifacts OpenSpec (specs, design, tasks) y `openspec validate`.
2. `/opsx-apply` implementa por `tasks.md` en el mismo branch/PR.
3. Dogfood: `make bootstrap` + flujo manual en Humanitarian Web contra Quickstart.
4. Rollback: revert commit apply; contrato local se redespliega con target Makefile previo.

## Open Questions

- Monto mínimo/máximo por raise en MVP (producto — default sin límite on-chain más validación UI básica).
- Persistencia de historial de aportes en cliente vs solo explorer (defer post-MVP).