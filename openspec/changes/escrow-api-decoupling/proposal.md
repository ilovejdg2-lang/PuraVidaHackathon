## Why

La lógica de DB/escrow vivía en rutas del frontend (`apps/web/app/api/escrow/*`,
`campaign-donation.ts`), duplicando el dominio del API, acoplando web a
`pg`/Stellar/Trustless Work y rompiendo el build por resolución de módulos no
hoisted.

## What Changes

- Mover `preview`/`prepare`/`submit` de donación y el proxy demo de escrow al API
  NestJS (`EscrowModule` + `DonationsService`).
- `apps/web` queda con proxies delgados hacia la API; se eliminan `pg` y
  `@humanitarian-platform/stellar` de web.
- Helpers compartidos (`fundPayload`, `deployPayload`, `USDC_ISSUER`, `address`,
  `amount`) → `packages/shared/src/trustless-work.ts`.

## Capabilities

### New Capabilities

- `escrow-api-decoupling`: el API es dueño de datos y escrow; web solo UI + proxy.

## Impact

`apps/api` gana las operaciones de donación/escrow; `apps/web` pierde dependencias
de DB y Stellar. No cambia SQL, esquema ni contratos Soroban.
