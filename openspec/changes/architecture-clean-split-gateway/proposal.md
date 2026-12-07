## Why

El ADR 0001 mapea `apps/web` = Presentation y `apps/api` = Application, pero en la
práctica `apps/web` contiene **dos contextos de ejecución**: el navegador (UI) y un
gateway server-side (`app/api/*`). El límite navegador↔backend es inconsistente:

- Algunos flujos llaman a Nest **directo desde el browser** (`apiBase()` →
  `NEXT_PUBLIC_API_URL`): campañas, transparencia, materials, `EscrowProduction`.
- Otros pasan por el gateway Next (`/api/escrow/*`): donación, demo.

Esto rompe la separación "todo lo que corre en el browser" y deja la frontera de
clean architecture imprecisa. El split correcto es **hexagonal (Ports & Adapters)**,
con un único puerto de entrada desde la UI hacia un gateway explícito.

## What Changes

- Definir 4 capas explícitas: **client** (`apps/web`, solo browser) → **gateway**
  (BFF server-side, módulo aparte) → **application** (`apps/api`, Nest) →
  **infraestructura** (adapters externos).
- Unificar el tráfico browser→Nest para que pase **todo por el gateway**; eliminar
  las llamadas directas `NEXT_PUBLIC_API_URL` desde componentes client.
- Mover el gateway (`src/escrow/proxy.ts`, `src/escrow/guard.ts`,
  `app/api/escrow/*`) a un módulo BFF explícito, fuera de la capa de presentación.
- Codificar los puertos/adapters (hexagonal) también del lado *driving* (UI→gateway).

## Capabilities

### New Capabilities

- `architecture-clean-split-gateway`: límite único navegador↔backend; gateway
  separado; sin llamadas directas del browser a Nest ni a servicios externos.

## Impact

`apps/web` queda como capa 0 (UI) con un único acoplamiento (gateway). `apps/api`
conserva el dominio. No cambia SQL, esquema ni contratos Soroban. Se reorganizan
módulos de `apps/web`; se eliminan referencias `NEXT_PUBLIC_API_URL` en client.
