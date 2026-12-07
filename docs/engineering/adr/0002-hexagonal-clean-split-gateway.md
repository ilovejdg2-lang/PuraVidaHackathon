# ADR 0002 — Split hexagonal por capas de ejecución (Ports & Adapters)

- **Status:** Accepted
- **Date:** 2026-12-07
- **Context:** OpenSpec `architecture-clean-split-gateway`
- **Replaces:** ADR 0001 (mapeo `apps/web`=Presentation sin distinguir el gateway server-side; frontera navegador↔backend inconsistente).

## Context

`apps/web` contiene dos contextos de ejecución: el navegador (UI) y un gateway
server-side (`app/api/*`). El tráfico browser→Nest es inconsistente: parte llama a
Nest **directo** (`apiBase()` → `NEXT_PUBLIC_API_URL`), parte pasa por el gateway
(`/api/escrow/*`). Esto rompe la separación "solo lo que corre en el browser" y
deja la frontera de clean architecture imprecisa.

## Decision

Adoptar una arquitectura hexagonal (Ports & Adapters) con 4 capas de ejecución:

1. **Client (capa 0)** — `apps/web` UI pura; corre solo en el navegador; sin
   secretos, sin SDK de cadena, sin acceso externo directo. Depende de un único
   puerto: el gateway.
2. **Gateway / BFF (capa 1)** — módulo server-side explícito (route handlers
   `/api/*`); autenticación, guard de origen, `forward` a Nest. Sin negocio.
3. **Application (capa 2)** — `apps/api` (NestJS); casos de uso + dominio
   (custodia, escrow, transparencia, identidad); dueño de secretos.
4. **Infraestructura (capa 3)** — adapters externos: Postgres/Neon, Trustless
   Work, Stellar (`packages/stellar`), contratos Soroban (`contracts/*`).

Invariantes:
- El navegador solo se comunica con el gateway; nunca directo a Nest ni a
  servicios externos.
- El gateway es un módulo separado de la UI.
- Los secretos (`TRUSTLESS_WORK_API_KEY`, DB, service-role) solo en capas 1–3.
- Un solo camino browser→Nest.
- El negocio vive solo en `apps/api`.

El backend ya es parcialmente hexagonal (`STORAGE_PORT` → `SupabaseStorage`;
`CustodyService` inyecta `TrustlessWork`, `StoragePort`, `IdentityDatabase`). Falta
completar el lado *driving* (UI→gateway).

## Consequences

- `apps/web` pasa a ser capa 0 pura, con un solo acoplamiento (gateway).
- Se eliminan las llamadas directas `NEXT_PUBLIC_API_URL` desde componentes client.
- El gateway se mueve a un módulo BFF explícito.
- `apps/api` conserva el dominio; no cambia SQL, esquema ni contratos Soroban.
