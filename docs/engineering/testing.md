# Testing de controladores / HTTP (capa API)

Pruebas de **controladores y capa HTTP** de la API NestJS. Se ejercitan los
endpoints `v1` con `supertest` contra una app Nest en memoria
(`@nestjs/testing`), **mockeando** `SupabaseSession` y los services de dominio.
Con esto se validan: códigos de estado, esquemas de respuesta, validación de
entrada (zod) y los códigos de error de la capa HTTP — sin depender de Postgres
ni de la red de Stellar.

## Ubicación y ejecución

- Archivos: `apps/api/test/**/*.controller.spec.ts` (+ helper compartido
  `apps/api/test/controller-test-helpers.ts`).
- Runner: `pnpm --filter @humanitarian-platform/api test` (Vitest). Tipeado:
  `pnpm --filter @humanitarian-platform/api typecheck`.
- Cada suite construye un módulo Nest mínimo (`controllers` + mocks de
  providers), iniciando la app con `createNestApplication()`.

## Qué se cubre

| Controlador | Endpoints / rutas cubiertas |
| --- | --- |
| `DonationsController` | `GET me/wallets/:id/balance`, `GET me/donations` (+cursor), `GET me/donations/:id/receipt`, `POST donations/preview`, `POST donations/prepare` (idempotency-key), `POST donations/submit`, `POST campaigns/:id/contributions`. |
| `EscrowController` | `POST escrow/deploy`, `POST escrow/fund`, `POST escrow/send-transaction`. |
| `CustodyController` | `POST custody/deploy/prepare\|submit\|reconcile`, `GET custody/balances`, `GET custody/evidences`, `POST custody/evidences/upload`, `POST custody/releases`, `POST custody/releases/:id/review`, `…/approval/prepare\|submit`, `…/prepare\|submit`, `…/reconcile`. |
| `MaterialsController` | `GET campaigns/:id/needs\|material-points`, `GET material-codes/:code`, `POST material-pledges`, `GET me/material-pledges(:id)`, `POST me/material-pledges/:id/cancel\|in-transit\|receive\|reject-remainder`, `GET me/campaigns/:id/material-pledges`, `POST me/campaigns/:id/material-points`, `POST material-contributions`, `GET me/material-contributions(:id)`, `POST me/material-contributions/:id/packages\|in-transit\|cancel`, `POST me/material-packages/receive`, `POST me/campaigns/:id/material-distributions`, `GET/POST me/material-contributions/:id/chat`. |
| `TransparencyController` | `GET campaigns/:id/transparency`, `GET campaigns/:id/movements` (?page), `GET campaigns/:id/disbursements`, `GET campaigns/:id/evidences`, `POST campaigns/:id/disbursements`, `POST …/disbursements/:id/status`, `POST …/disbursements/:id/confirm`, `POST campaigns/:id/evidences`. |
| `IdentityController` | `GET me`, `PATCH me/profile`, `PATCH me/geo-prefs`, `GET organizations`, `GET suppliers`, `POST me/demo-organization`, `POST admin/changes`, `POST me/wallets/challenges`, `POST me/wallets/verify`, `POST me/organizations/:id/designation`. |

## Códigos de error cubiertos

- **400** — validación zod (cuerpo/param/query/header inválido, IDs no uuid,
  XDR corto, content-type no soportado, enum inválido).
- **401** — falta Authorization / token malformado (mock de `SupabaseSession`).
- **409** — conflictos de dominio (p.ej. escrow ya existente).
- **503** — Supabase no disponible (`SessionMode 'unavailable'`).

## Cómo se verifica

1. `pnpm --filter @humanitarian-platform/api test` → verde.
2. `pnpm --filter @humanitarian-platform/api typecheck` → verde.
