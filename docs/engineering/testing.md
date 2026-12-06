# Pruebas del API (Vitest)

La API NestJS se prueba con **Vitest** (`apps/api`). El suite es unitario:
nada de red real, Postgres, Stellar, Trustless Work ni Supabase. Cubre dos capas:

- **Servicios** (`apps/api/src/**/*.spec.ts`): colaboradores mockeados (base de
  datos, `IdentityService`, `TrustlessWork`, `@humanitarian-platform/stellar`/`shared`).
- **Controladores / HTTP** (`apps/api/test/**/*.controller.spec.ts`): `supertest`
  contra una app Nest en memoria, mockeando `SupabaseSession` y los services.

## Comandos

```bash
# Correr todas las pruebas del API
pnpm --filter @humanitarian-platform/api test

# Watch mode
pnpm --filter @humanitarian-platform/api test:watch

# Cobertura (v8)
pnpm --filter @humanitarian-platform/api test:cov

# Typecheck del API (parte del gate)
pnpm --filter @humanitarian-platform/api typecheck
```

## Cobertura por servicio

Cada servicio de `apps/api/src` tiene su suite `*.spec.ts` colocado junto al
código. Los tests siguen la convención Given/When/Then en la descripción.

| Servicio / contexto | Archivo de tests | Qué cubre |
| --- | --- | --- |
| `donations/service.ts` | `donations/donations.spec.ts` | preview, prepare (idempotencia, saldo, XDR), submit (firma, concurrencia `23505`, re-relay), balance, history (paginación), receipt, reconcile/verify (confirmed / failed / unmatched) |
| `escrow/service.ts` | `escrow/escrow.spec.ts` | deploy (payload válido, ya existe, roles inválidos), fund (válido, monto inválido), sendTransaction |
| `custody/service.ts` | `custody/custody.spec.ts` | prepareDeploy (sin wallet designada, idempotente, feliz), submitDeploy (firma inválida, reconciliación a ready), balances, request (saldo/beneficiario), prepareApproval (self-approval, feliz), review, uploadEvidence (archivo inválido), prepare/submit/reconcile de liberación |
| `materials/service.ts` + `tracking.service.ts` | `materials/materials.service.spec.ts` | listPublicNeeds, createPledge (sobre-compromiso, campaña inactiva, idempotente, feliz), cancelPending, receive, rejectRemainder, lookupCode, createContribution (puntos, campaña) |
| `transparency/service.ts` | `transparency/transparency.service.spec.ts` | getTransparency, createDisbursement (custodia, escrow), transition/confirmDisbursement, createEvidence, markSyncError |
| `identity/service.ts` | `identity/identity.service.spec.ts` | updateProfileContact, updateGeoPrefs (migración), administer, challenge, verify, designatedWallet, designateOwnWallet |
| `identity/policy.ts` | `identity/policy.spec.ts` | matriz de permisos `permits` |
| `identity/demo-organization` | `identity/demo-organization.spec.ts` | demo organization |
| `materials` helpers | `materials/materials.spec.ts` | helpers compartidos (disponibilidad, recepción parcial, códigos públicos, QR) |
| `transparency` helpers | `transparency/transparency.spec.ts` | métricas, transiciones, links de explorer |
| `campaigns` | `campaigns/campaigns.spec.ts` | campañas |

## Convenciones de mock

- **Base de datos**: se reemplaza `IdentityDatabase.transaction` por un `fn(db)`
  donde `db` es un objeto `{ query: vi.fn() }` que despacha por contenido SQL.
- **Stellar**: `@humanitarian-platform/stellar` se mockea con `vi.mock` +
  `vi.hoisted` (p. ej. `donationBalance`, `inspectDepositEnvelope`,
  `verifyPreparedTestnetTransaction`, `verifyCavosMessage`).
- **Trustless Work**: se instancia un `TrustlessWork` falso con
  `tw.state / balance / buildDeploy / buildRelease / buildApproval / submit /
  relay / transactionConfirmed / existsCampaign`.
- **Supabase / evidencias**: el `fetch` global se puede stubbear con
  `vi.stubGlobal('fetch', ...)` cuando el test lo requiere.
- Los helpers puros de `@humanitarian-platform/shared` (`formatMoney`,
  `parseMoney`, `fundPayload`, `deployPayload`, ...) se usan reales.

## Testing de controladores / HTTP (capa API)

Pruebas de **controladores y capa HTTP** de la API NestJS. Se ejercitan los
endpoints `v1` con `supertest` contra una app Nest en memoria
(`@nestjs/testing`), **mockeando** `SupabaseSession` y los services de dominio.
Con esto se validan: códigos de estado, esquemas de respuesta, validación de
entrada (zod) y los códigos de error de la capa HTTP — sin depender de Postgres
ni de la red de Stellar.

### Ubicación y ejecución

- Archivos: `apps/api/test/**/*.controller.spec.ts` (+ helper compartido
  `apps/api/test/controller-test-helpers.ts`).
- Runner: `pnpm --filter @humanitarian-platform/api test` (Vitest). Tipeado:
  `pnpm --filter @humanitarian-platform/api typecheck`.
- Cada suite construye un módulo Nest mínimo (`controllers` + mocks de
  providers), iniciando la app con `createNestApplication()`.

### Qué se cubre

| Controlador | Endpoints / rutas cubiertas |
| --- | --- |
| `DonationsController` | `GET me/wallets/:id/balance`, `GET me/donations` (+cursor), `GET me/donations/:id/receipt`, `POST donations/preview`, `POST donations/prepare` (idempotency-key), `POST donations/submit`, `POST campaigns/:id/contributions`. |
| `EscrowController` | `POST escrow/deploy`, `POST escrow/fund`, `POST escrow/send-transaction`. |
| `CustodyController` | `POST custody/deploy/prepare\|submit\|reconcile`, `GET custody/balances`, `GET custody/evidences`, `POST custody/evidences/upload`, `POST custody/releases`, `POST custody/releases/:id/review`, `…/approval/prepare\|submit`, `…/prepare\|submit`, `…/reconcile`. |
| `MaterialsController` | `GET campaigns/:id/needs\|material-points`, `GET material-codes/:code`, `POST material-pledges`, `GET me/material-pledges(:id)`, `POST me/material-pledges/:id/cancel\|in-transit\|receive\|reject-remainder`, `GET me/campaigns/:id/material-pledges`, `POST me/campaigns/:id/material-points`, `POST material-contributions`, `GET me/material-contributions(:id)`, `POST me/material-contributions/:id/packages\|in-transit\|cancel`, `POST me/material-packages/receive`, `POST me/campaigns/:id/material-distributions`, `GET/POST me/material-contributions/:id/chat`. |
| `TransparencyController` | `GET campaigns/:id/transparency`, `GET campaigns/:id/movements` (?page), `GET campaigns/:id/disbursements`, `GET campaigns/:id/evidences`, `POST campaigns/:id/disbursements`, `POST …/disbursements/:id/status`, `POST …/disbursements/:id/confirm`, `POST campaigns/:id/evidences`. |
| `IdentityController` | `GET me`, `PATCH me/profile`, `PATCH me/geo-prefs`, `GET organizations`, `GET suppliers`, `POST me/demo-organization`, `POST admin/changes`, `POST me/wallets/challenges`, `POST me/wallets/verify`, `POST me/organizations/:id/designation`. |

### Códigos de error cubiertos

- **400** — validación zod (cuerpo/param/query/header inválido, IDs no uuid,
  XDR corto, content-type no soportado, enum inválido).
- **401** — falta Authorization / token malformado (mock de `SupabaseSession`).
- **409** — conflictos de dominio (p.ej. escrow ya existente).
- **503** — Supabase no disponible (`SessionMode 'unavailable'`).

### Cómo se verifica

1. `pnpm --filter @humanitarian-platform/api test` → verde.
2. `pnpm --filter @humanitarian-platform/api typecheck` → verde.

## Gate

- `pnpm test` (turbo) corre toda la suite del API. El gate de CI exige:
  - `pnpm --filter @humanitarian-platform/api test` verde.
  - `pnpm --filter @humanitarian-platform/api typecheck` verde.
  - `pnpm --filter @humanitarian-platform/api lint` verde.
