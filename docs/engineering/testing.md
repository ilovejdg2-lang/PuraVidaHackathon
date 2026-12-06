# Pruebas (Vitest)

El monorepo se prueba con **Vitest**. El suite es unitario: nada de red real,
Postgres, Stellar, Trustless Work ni Supabase. Cubre:

- **API — servicios** (`apps/api/src/**/*.spec.ts`): colaboradores mockeados.
- **API — controladores / HTTP** (`apps/api/test/**/*.controller.spec.ts`).
- **packages/shared** (`packages/shared/test/**/*.spec.ts`).

## API — servicios

Cada servicio de `apps/api/src` tiene su suite `*.spec.ts` junto al código. Los
tests siguen la convención Given/When/Then en la descripción.

```bash
pnpm --filter @humanitarian-platform/api test
pnpm --filter @humanitarian-platform/api test:watch
pnpm --filter @humanitarian-platform/api test:cov
pnpm --filter @humanitarian-platform/api typecheck
```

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

### Convenciones de mock

- **Base de datos**: `IdentityDatabase.transaction` se reemplaza por un `fn(db)`
  donde `db` es `{ query: vi.fn() }` que despacha por contenido SQL.
- **Stellar**: `@humanitarian-platform/stellar` se mockea con `vi.mock` +
  `vi.hoisted` (p. ej. `donationBalance`, `inspectDepositEnvelope`,
  `verifyPreparedTestnetTransaction`, `verifyCavosMessage`).
- **Trustless Work**: `TrustlessWork` falso con `tw.state / balance /
  buildDeploy / buildRelease / buildApproval / submit / relay /
  transactionConfirmed / existsCampaign`.
- **Auth / sesión**: se mockea el guard de sesión (`SupabaseSession` hoy;
  migración a Auth.js) y `fetch` global con `vi.stubGlobal` para evidencias.
  La base de datos es **Neon** (Postgres); no se usa Supabase como DB.
- Los helpers puros de `@humanitarian-platform/shared` se usan reales.

## API — controladores / HTTP

Se ejercitan los endpoints `v1` con `supertest` contra una app Nest en memoria
(`@nestjs/testing`), mockeando `SupabaseSession` y los services. Valida códigos,
esquemas, zod y errores HTTP — sin Postgres ni red Stellar.

```bash
pnpm --filter @humanitarian-platform/api test
pnpm --filter @humanitarian-platform/api typecheck
```

- Archivos: `apps/api/test/**/*.controller.spec.ts` + `controller-test-helpers.ts`.

| Controlador | Endpoints / rutas cubiertas |
| --- | --- |
| `DonationsController` | `GET me/wallets/:id/balance`, `GET me/donations` (+cursor), `GET me/donations/:id/receipt`, `POST donations/preview`, `POST donations/prepare` (idempotency-key), `POST donations/submit`, `POST campaigns/:id/contributions`. |
| `EscrowController` | `POST escrow/deploy`, `POST escrow/fund`, `POST escrow/send-transaction`. |
| `CustodyController` | `POST custody/deploy/prepare\|submit\|reconcile`, `GET custody/balances`, `GET custody/evidences`, `POST custody/evidences/upload`, `POST custody/releases`, `POST custody/releases/:id/review`, `…/approval/prepare\|submit`, `…/prepare\|submit`, `…/reconcile`. |
| `MaterialsController` | `GET campaigns/:id/needs\|material-points`, `GET material-codes/:code`, `POST material-pledges`, `GET me/material-pledges(:id)`, `POST me/material-pledges/:id/cancel\|in-transit\|receive\|reject-remainder`, `GET me/campaigns/:id/material-pledges`, `POST me/campaigns/:id/material-points`, `POST material-contributions`, `GET me/material-contributions(:id)`, `POST me/material-contributions/:id/packages\|in-transit\|cancel`, `POST me/material-packages/receive`, `POST me/campaigns/:id/material-distributions`, `GET/POST me/material-contributions/:id/chat`. |
| `TransparencyController` | `GET campaigns/:id/transparency`, `GET campaigns/:id/movements` (?page), `GET campaigns/:id/disbursements`, `GET campaigns/:id/evidences`, `POST campaigns/:id/disbursements`, `POST …/disbursements/:id/status`, `POST …/disbursements/:id/confirm`, `POST campaigns/:id/evidences`. |
| `IdentityController` | `GET me`, `PATCH me/profile`, `PATCH me/geo-prefs`, `GET organizations`, `GET suppliers`, `POST me/demo-organization`, `POST admin/changes`, `POST me/wallets/challenges`, `POST me/wallets/verify`, `POST me/organizations/:id/designation`. |

Códigos cubiertos: **400** (zod), **401** (Authorization/token), **409**
(conflictos), **503** (servicio de sesión no disponible).

## packages/shared

```bash
pnpm --filter @humanitarian-platform/shared test
pnpm --filter @humanitarian-platform/shared test:watch
pnpm --filter @humanitarian-platform/shared build
pnpm --filter @humanitarian-platform/shared typecheck
pnpm --filter @humanitarian-platform/shared lint
```

El build (`tsc -p tsconfig.json`) solo compila `src/`; los tests no se emiten a
`dist/` y no afectan el empaquetado.

| Módulo | Funciones / entidades cubiertas |
| --- | --- |
| `money.ts` | `parseMoney`, `formatMoney`, `assertPositiveMoney`, `addMoney`, `subMoney`, `maxMoney`, `minMoney`, `moneyCmp`, `progressBasisPoints`, `progressPercentLabel`, `remainingToGoal` |
| `trustless-work.ts` | `address`, `amount`, `deployPayload`, `fundPayload`, `USDC_ISSUER` |
| `qr-label.ts` | `qrMatrix` (matriz 21×21, normalización, finder patterns, validación) |
| `materials.ts` | `parseQuantity`, `formatQuantity`, `assertPositiveQuantity`, `pendingToReceive`, `availableForNewPledges`, `materialCoverage`, `applyPartialReceive`, códigos públicos, `assertContributionLines`, `assertPackagingPlan`, `applyPackageAccept`, `assertDistributable` |
| `geo-mail.ts` | `profileWantsCampaignMail` |
| `latam-geo.ts` | catálogo/LATAM, `CR_CANTONS`, `isLatamCountryCode`, `latamCountryName`, `latamCountryBounds`, `findCrCanton`, `isContactComplete`, `campaignAllowsDonorCountry` |
| `transparency.ts` | `buildTransparencyMetrics`, `assertCustodyAllowsDisbursement`, `remainingCustodyAfter`, `canTransitionDisbursement` |
| `campaigns.ts` | `canTransitionCampaignStatus`, `isPublicCampaignStatus`, `acceptsDonations`, `donationBlockReason`, `escrowOperatorNextStep`, `buildCampaignProgress` |

Convenciones: tests BDD-legibles (Given/When/Then), caminos felices + invariantes
(escalas, alfabetos, transiciones), sin catches silenciosos.

## Gate

- API: `pnpm --filter @humanitarian-platform/api test` + `typecheck` + `lint`.
- Shared: `pnpm --filter @humanitarian-platform/shared test` + `build` + `typecheck` + `lint`.
- CI corre `test` de API y de web (`test:escrow`) + MegaLinter.
